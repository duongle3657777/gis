const START_CENTER = [21.0462, 105.7935];
    const OSRM_URL = "https://router.project-osrm.org/route/v1/driving/";
    const VALHALLA_URL = "https://valhalla1.openstreetmap.de/route";
const GEOCODER_URL = "https://nominatim.openstreetmap.org/search";
const GEOCODER_MIN_INTERVAL_MS = 1100;
    const FLOOD_RADIUS_DEFAULT = 100;
    const ROUTE_SAFETY_BUFFER_METERS = 25;
    const FLOOD_POLYGON_SIDES = 32;
    const MAX_ALTERNATIVE_ROUTES = 3;
    const ROUTE_COLORS = ["#16834b", "#7652c8", "#cf711f"];

    let map;
    let mode = "origin";
    let origin = null;
    let destination = null;
    let originMarker = null;
    let destinationMarker = null;
    let searchMarker = null;
    let lastGeocoderRequestAt = 0;
    let searchInProgress = false;
    const floodPoints = [];
    const floodMarkers = [];
    const floodCircles = [];
    let routeLines = [];
    let routeVisibilityEntries = [];
    let requestSequence = 0;

    const statusNode = document.getElementById("status");
    const resultsNode = document.getElementById("results");
    const routeControlsNode = document.getElementById("route-controls");
    const mapHelpNode = document.getElementById("map-help-text");

    function updateSelectionSummary() {
      const entries = [
        ["origin-summary", "origin-state", Boolean(origin), origin ? "Đã đặt" : "Chưa đặt"],
        ["destination-summary", "destination-state", Boolean(destination), destination ? "Đã đặt" : "Chưa đặt"],
        [
          "flood-summary",
          "flood-state",
          floodPoints.length > 0,
          floodPoints.length > 0 ? floodPoints.length + " điểm" : "Chưa thêm"
        ]
      ];
      entries.forEach(([rowId, stateId, ready, label]) => {
        document.getElementById(rowId).dataset.ready = String(ready);
        document.getElementById(stateId).textContent = label;
      });
    }

    function setStatus(message, kind) {
      statusNode.textContent = message;
      statusNode.className = "status" + (kind ? " " + kind : "");
    }

    function showSearchMessage(message) {
      const results = document.getElementById("search-results");
      results.replaceChildren();
      const note = document.createElement("p");
      note.className = "small search-results-message";
      note.textContent = message;
      results.appendChild(note);
      results.hidden = false;
    }

    function selectSearchResult(place) {
      const latitude = Number(place.lat);
      const longitude = Number(place.lon);
      if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
        showSearchMessage("Kết quả địa điểm không có tọa độ hợp lệ.");
        return;
      }

      const location = [latitude, longitude];
      if (searchMarker) map.removeLayer(searchMarker);
      const popupContent = document.createElement("span");
      popupContent.textContent = place.display_name;
      searchMarker = L.marker(location, {
        icon: makeIcon("TÌM", "search"),
        title: place.display_name
      }).addTo(map).bindPopup(popupContent).openPopup();

      if (Array.isArray(place.boundingbox) && place.boundingbox.length === 4) {
        const [south, north, west, east] = place.boundingbox.map(Number);
        const bounds = L.latLngBounds([south, west], [north, east]);
        if (bounds.isValid()) {
          map.fitBounds(bounds.pad(0.15), { maxZoom: 17 });
        } else {
          map.setView(location, 16);
        }
      } else {
        map.setView(location, 16);
      }

      document.getElementById("search-results").hidden = true;
      setStatus("Đã định vị: " + place.display_name +
        ". Chọn chế độ A, B hoặc điểm ngập rồi nhấp chính xác lên bản đồ.", "success");
    }

    async function searchPlaces(event) {
      event.preventDefault();
      if (searchInProgress) return;

      const input = document.getElementById("place-search-input");
      const query = input.value.trim();
      if (!query) {
        input.focus();
        return;
      }

      searchInProgress = true;
      const searchButton = document.getElementById("place-search-button");
      searchButton.disabled = true;
      showSearchMessage("Đang tìm địa điểm trong Việt Nam…");

      try {
        const wait = Math.max(
          0,
          GEOCODER_MIN_INTERVAL_MS - (Date.now() - lastGeocoderRequestAt)
        );
        if (wait > 0) await new Promise(resolve => setTimeout(resolve, wait));
        lastGeocoderRequestAt = Date.now();

        const params = new URLSearchParams({
          format: "jsonv2",
          addressdetails: "1",
          countrycodes: "vn",
          limit: "5",
          "accept-language": "vi",
          q: query
        });
        const response = await fetch(GEOCODER_URL + "?" + params.toString());
        if (!response.ok) {
          throw new Error("Dịch vụ tìm địa điểm trả về HTTP " + response.status + ".");
        }

        const places = await response.json();
        if (!Array.isArray(places)) {
          throw new Error("Dịch vụ tìm kiếm trả về dữ liệu không hợp lệ.");
        }
        if (places.length === 0) {
          showSearchMessage("Không tìm thấy kết quả tại Việt Nam. Thử tên đường, phường/xã, quận/huyện hoặc tỉnh/thành phố.");
          return;
        }

        const results = document.getElementById("search-results");
        results.replaceChildren();
        places.forEach(place => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "search-result";
          button.textContent = place.display_name || "Địa điểm chưa có tên";
          button.addEventListener("click", () => selectSearchResult(place));
          results.appendChild(button);
        });
        results.hidden = false;
        setStatus("Tìm thấy " + places.length + " kết quả. Chọn một địa điểm để phóng bản đồ.");
      } catch (error) {
        console.error(error);
        showSearchMessage(error.message || "Không thể tìm địa điểm lúc này.");
        setStatus(error.message || "Dịch vụ tìm kiếm địa điểm hiện không khả dụng.", "error");
      } finally {
        searchInProgress = false;
        searchButton.disabled = false;
      }
    }

    function formatDistance(meters) {
      return meters >= 1000 ? (meters / 1000).toFixed(2) + " km" : Math.round(meters) + " m";
    }

    function formatDuration(seconds) {
      const minutes = Math.round(seconds / 60);
      return minutes < 60 ? minutes + " phút" : Math.floor(minutes / 60) + " giờ " + (minutes % 60) + " phút";
    }

    function makeIcon(label, markerClass) {
      return L.divIcon({
        className: "",
        html: '<div class="map-marker ' + markerClass + '">' + label + "</div>",
        iconSize: [36, 36],
        iconAnchor: [18, 18]
      });
    }

    function clearRoutes() {
      routeLines.forEach(line => map.removeLayer(line));
      routeLines = [];
      routeVisibilityEntries = [];
      routeControlsNode.hidden = true;
    }

    function setRouteVisible(entry, visible, fitMap) {
      entry.visible = visible;
      if (entry.toggle) entry.toggle.checked = visible;
      if (visible) {
        entry.line.addTo(map);
      } else {
        map.removeLayer(entry.line);
      }
      if (fitMap) fitVisibleRoutes();
    }

    function fitVisibleRoutes() {
      const visibleLines = routeVisibilityEntries
        .filter(entry => entry.visible)
        .map(entry => entry.line);
      if (visibleLines.length > 0) {
        map.fitBounds(L.featureGroup(visibleLines).getBounds().pad(0.12));
      }
    }

    function setAllRouteVisibility(includeAlternatives) {
      routeVisibilityEntries.forEach(entry => {
        setRouteVisible(entry, includeAlternatives || entry.isPrimary || entry.alternativeIndex === 0, false);
      });
      fitVisibleRoutes();
    }

    function invalidateRoutes() {
      requestSequence += 1;
      clearRoutes();
      resultsNode.textContent = "Vị trí hoặc giả định đã thay đổi. Tính lại tuyến để cập nhật kết quả.";
    }

    function setMode(nextMode) {
      mode = nextMode;
      document.querySelectorAll(".mode-list button").forEach(button => {
        const selected = button.id === "mode-" + nextMode;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
      });
      const labels = {
        origin: "Đang chọn điểm đi: nhấp vị trí A trên bản đồ.",
        destination: "Đang chọn điểm đến: nhấp vị trí B trên bản đồ.",
        flood: "Đang thêm điểm ngập giả định: nhấp vị trí trên bản đồ."
      };
      const mapInstructions = {
        origin: "Bước 1/3 · Nhấp lên bản đồ để đặt điểm xuất phát A.",
        destination: "Bước 2/3 · Nhấp lên bản đồ để đặt điểm đến B.",
        flood: "Bước 3/3 · Nhấp một hoặc nhiều vị trí để thêm điểm ngập."
      };
      mapHelpNode.textContent = mapInstructions[nextMode];
      setStatus(labels[nextMode]);
    }

    function addFloodPoint(position) {
      const index = floodPoints.length + 1;
      floodPoints.push(position);
      floodMarkers.push(L.marker(position, {
        icon: makeIcon("N" + index, "flood"),
        title: "Điểm ngập giả định " + index
      }).addTo(map));
      const radius = (Number(document.getElementById("radius").value) || FLOOD_RADIUS_DEFAULT) +
        ROUTE_SAFETY_BUFFER_METERS;
      floodCircles.push(L.circle(position, {
        radius,
        color: "#c62828",
        weight: 2,
        fillColor: "#ef4444",
        fillOpacity: 0.16
      }).addTo(map));
      updateSelectionSummary();
      setStatus("Đã thêm điểm ngập giả định N" + index + ". Có " + floodPoints.length + " điểm ngập.");
    }

    function handleMapClick(position) {
      invalidateRoutes();
      if (mode === "origin") {
        origin = position;
        if (originMarker) map.removeLayer(originMarker);
        originMarker = L.marker(position, { icon: makeIcon("A", "origin"), title: "Điểm đi" }).addTo(map);
        updateSelectionSummary();
        setMode("destination");
      } else if (mode === "destination") {
        destination = position;
        if (destinationMarker) map.removeLayer(destinationMarker);
        destinationMarker = L.marker(position, { icon: makeIcon("B", "destination"), title: "Điểm đến" }).addTo(map);
        updateSelectionSummary();
        setMode("flood");
      } else {
        addFloodPoint(position);
      }
    }

    function pointToSegmentMeters(point, start, end) {
      const radians = Math.PI / 180;
      const scaleX = 111320 * Math.cos(point[0] * radians);
      const scaleY = 110540;
      const px = point[1] * scaleX;
      const py = point[0] * scaleY;
      const ax = start[1] * scaleX;
      const ay = start[0] * scaleY;
      const bx = end[1] * scaleX;
      const by = end[0] * scaleY;
      const dx = bx - ax;
      const dy = by - ay;
      const lengthSquared = dx * dx + dy * dy;
      const t = lengthSquared === 0
        ? 0
        : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
      return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
    }

    function nearestRouteApproach(point, path) {
      let closest = { distance: Infinity, segmentIndex: 0, t: 0, direction: [1, 0] };
      for (let index = 0; index < path.length - 1; index += 1) {
        const start = path[index];
        const end = path[index + 1];
        const scaleX = 111320 * Math.cos(point[0] * Math.PI / 180);
        const scaleY = 110540;
        const px = point[1] * scaleX;
        const py = point[0] * scaleY;
        const ax = start[1] * scaleX;
        const ay = start[0] * scaleY;
        const bx = end[1] * scaleX;
        const by = end[0] * scaleY;
        const dx = bx - ax;
        const dy = by - ay;
        const lengthSquared = dx * dx + dy * dy;
        const t = lengthSquared === 0
          ? 0
          : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lengthSquared));
        const distance = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
        if (distance < closest.distance) {
          const length = Math.hypot(dx, dy) || 1;
          closest = {
            distance,
            segmentIndex: index,
            t,
            direction: [dx / length, dy / length]
          };
        }
      }
      return closest;
    }

    function routeFloodIntersections(route, radius) {
      const coordinates = route.geometry && route.geometry.coordinates;
      if (!Array.isArray(coordinates) || coordinates.length < 2) {
        throw new Error("Dịch vụ định tuyến không trả về đủ hình học đường để kiểm tra vùng ngập.");
      }
      const path = coordinates.map(coordinate => [coordinate[1], coordinate[0]]);
      return floodPoints
        .map((point, floodIndex) => ({
          floodIndex,
          ...nearestRouteApproach(point, path)
        }))
        .filter(intersection => intersection.distance <= radius)
        .sort((a, b) => (a.segmentIndex + a.t) - (b.segmentIndex + b.t));
    }

    function routeIntersectsFloodArea(route, radius) {
      return routeFloodIntersections(route, radius).length > 0;
    }

    function routeHasDetourIssues(route) {
      const coordinates = route.geometry.coordinates;
      const path = coordinates.map(coordinate => [coordinate[1], coordinate[0]]);
      const waypoints = route.waypoints || [];
      if (waypoints.some(waypoint => waypoint.distance > 100)) return true;

      for (let waypointIndex = 1; waypointIndex < waypoints.length - 1; waypointIndex += 1) {
        const waypoint = waypoints[waypointIndex];
        if (waypoint.distance > 100) return true;
        const point = [waypoint.location[1], waypoint.location[0]];
        let nearestIndex = 0;
        let nearestDistance = Infinity;
        path.forEach((pathPoint, index) => {
          const distance = pointToSegmentMeters(point, pathPoint, pathPoint);
          if (distance < nearestDistance) {
            nearestDistance = distance;
            nearestIndex = index;
          }
        });
        if (nearestIndex === 0 || nearestIndex >= path.length - 1) continue;

        const previous = path[nearestIndex - 1];
        const current = path[nearestIndex];
        const next = path[nearestIndex + 1];
        const scaleX = 111320 * Math.cos(current[0] * Math.PI / 180);
        const incoming = [
          (current[1] - previous[1]) * scaleX,
          (current[0] - previous[0]) * 110540
        ];
        const outgoing = [
          (next[1] - current[1]) * scaleX,
          (next[0] - current[0]) * 110540
        ];
        const incomingLength = Math.hypot(incoming[0], incoming[1]);
        const outgoingLength = Math.hypot(outgoing[0], outgoing[1]);
        if (incomingLength > 0 && outgoingLength > 0) {
          const directionDot = (
            incoming[0] * outgoing[0] + incoming[1] * outgoing[1]
          ) / (incomingLength * outgoingLength);
          if (directionDot < -0.82) return true;
        }
      }

      let totalLength = 0;
      let retracedLength = 0;
      const traversedSegments = new Map();
      for (let index = 1; index < path.length; index += 1) {
        const start = path[index - 1];
        const end = path[index];
        const length = pointToSegmentMeters(end, start, start);
        if (length < 1) continue;
        totalLength += length;
        const startKey = start[0].toFixed(5) + "," + start[1].toFixed(5);
        const endKey = end[0].toFixed(5) + "," + end[1].toFixed(5);
        const segmentKey = startKey + ">" + endKey;
        const reverseKey = endKey + ">" + startKey;
        if (traversedSegments.has(reverseKey)) {
          retracedLength += length;
        } else {
          traversedSegments.set(segmentKey, true);
        }
      }
      return totalLength > 0 && retracedLength / totalLength > 0.05;
    }

    function isSafeRoute(route, radius) {
      return !routeIntersectsFloodArea(route, radius) && !routeHasDetourIssues(route);
    }

    function endpointFloodZones(radius, startPoint, endPoint) {
      const startIndices = [];
      const endIndices = [];
      floodPoints.forEach((point, index) => {
        if (pointToSegmentMeters(startPoint, point, point) <= radius) startIndices.push(index);
        if (pointToSegmentMeters(endPoint, point, point) <= radius) endIndices.push(index);
      });

      const protectedIndices = new Set([...startIndices, ...endIndices]);
      return {
        protectedIndices,
        startInside: startIndices.length > 0,
        endInside: endIndices.length > 0
      };
    }

    function isSafeFloodAvoidingRoute(route, radius) {
      if (routeHasDetourIssues(route)) return false;
      const path = routePath(route);
      if (path.length < 2) return false;
      const zones = endpointFloodZones(radius, origin, destination);
      route.endpointFloodStart = zones.startInside;
      route.endpointFloodEnd = zones.endInside;

      const segmentTouchesEndpointZone = [];
      for (let index = 1; index < path.length; index += 1) {
        let touchesEndpointZone = false;
        for (let floodIndex = 0; floodIndex < floodPoints.length; floodIndex += 1) {
          const distance = pointToSegmentMeters(floodPoints[floodIndex], path[index - 1], path[index]);
          if (distance > radius) continue;
          if (!zones.protectedIndices.has(floodIndex)) return false;
          touchesEndpointZone = true;
        }
        segmentTouchesEndpointZone.push(touchesEndpointZone);
      }

      if (!zones.startInside && !zones.endInside) {
        return !segmentTouchesEndpointZone.some(Boolean);
      }

      let phase = zones.startInside ? "start" : "middle";
      for (const touchesZone of segmentTouchesEndpointZone) {
        if (phase === "start") {
          if (touchesZone) continue;
          phase = "middle";
          continue;
        }
        if (phase === "middle") {
          if (touchesZone) {
            if (!zones.endInside) return false;
            phase = "end";
          }
          continue;
        }
        if (!touchesZone) return false;
      }

      const firstInteriorPoint = zones.startInside ? 1 : 0;
      const lastInteriorPoint = path.length - (zones.endInside ? 1 : 0);
      for (let index = firstInteriorPoint; index < lastInteriorPoint; index += 1) {
        if (floodPoints.every(point =>
          pointToSegmentMeters(path[index], point, point) > radius
        )) return true;
      }
      return false;
    }

    function buildFloodExclusionRings(radius, extraMargin) {
      const polygonRadius = (radius + extraMargin) / Math.cos(Math.PI / FLOOD_POLYGON_SIDES) + 2;
      const metersPerLatitude = 110540;
      const endpointZones = endpointFloodZones(
        radius + extraMargin,
        origin,
        destination
      );

      return floodPoints
        .map((center, index) => ({ center, index }))
        .filter(item => !endpointZones.protectedIndices.has(item.index))
        .map(({ center }) => {
          const metersPerLongitude = 111320 * Math.cos(center[0] * Math.PI / 180);
          const ring = [];
          for (let index = 0; index < FLOOD_POLYGON_SIDES; index += 1) {
            const angle = 2 * Math.PI * index / FLOOD_POLYGON_SIDES;
            ring.push([
              Number((center[1] + polygonRadius * Math.cos(angle) / metersPerLongitude).toFixed(6)),
              Number((center[0] + polygonRadius * Math.sin(angle) / metersPerLatitude).toFixed(6))
            ]);
          }
          ring.push(ring[0].slice());
          return ring;
        });
    }

    async function requestValhallaRoutes(radius, extraMargin) {
      const exclusionRings = buildFloodExclusionRings(radius, extraMargin);
      const payload = {
        locations: [
          { lat: origin[0], lon: origin[1] },
          { lat: destination[0], lon: destination[1] }
        ],
        costing: "auto",
        units: "kilometers",
        format: "osrm",
        shape_format: "geojson",
        alternates: 3
      };
      if (exclusionRings.length > 0) payload.exclude_polygons = exclusionRings;
      const url = VALHALLA_URL + "?json=" + encodeURIComponent(JSON.stringify(payload));
      const response = await fetch(url);
      let data;
      try {
        data = await response.json();
      } catch (error) {
        if (!response.ok) {
          throw new Error("Dịch vụ Valhalla trả về HTTP " + response.status + ".");
        }
        throw new Error("Valhalla trả về dữ liệu JSON không hợp lệ.");
      }
      if (data.code === "NoRoute" || data.code === "NoSegment") return [];
      if (!response.ok) {
        throw new Error("Dịch vụ Valhalla trả về HTTP " + response.status + ".");
      }
      if (data.code !== "Ok" || !Array.isArray(data.routes)) {
        throw new Error(data.error || data.message || "Valhalla không trả về tuyến hợp lệ.");
      }
      return data.routes.map(route => {
        if (!route.geometry || !Array.isArray(route.geometry.coordinates) ||
            route.geometry.coordinates.length < 2) {
          throw new Error("Valhalla không trả về đủ hình học đường để kiểm tra vùng ngập.");
        }
        return Object.assign(route, { waypoints: data.waypoints || [] });
      });
    }

    async function requestRoute(points) {
      const coordinates = points.map(point => point[1] + "," + point[0]).join(";");
      const url = OSRM_URL + coordinates + "?alternatives=false&steps=false&overview=full&geometries=geojson";
      const response = await fetch(url);
      if (!response.ok) throw new Error("Dịch vụ định tuyến trả về HTTP " + response.status + ".");
      const data = await response.json();
      if (data.code !== "Ok" || !Array.isArray(data.routes) || data.routes.length === 0) {
        throw new Error("OSRM không tìm được tuyến qua các điểm trung gian.");
      }
      if (!data.routes[0].geometry || data.routes[0].geometry.coordinates.length < 2) {
        throw new Error("OSRM không trả về đủ hình học đường để kiểm tra tuyến thay thế.");
      }
      return Object.assign(data.routes[0], {
        waypoints: data.waypoints || []
      });
    }

    function routeSignature(route) {
      const coordinates = route.geometry.coordinates;
      const sampleCount = Math.min(9, coordinates.length);
      const samples = [];
      for (let index = 0; index < sampleCount; index += 1) {
        const coordinateIndex = Math.round(index * (coordinates.length - 1) / Math.max(1, sampleCount - 1));
        const coordinate = coordinates[coordinateIndex];
        samples.push(coordinate[0].toFixed(4) + "," + coordinate[1].toFixed(4));
      }
      return samples.join("|");
    }

    function addDistinctRoute(routes, route) {
      const signature = routeSignature(route);
      if (routes.some(existing => routeSignature(existing) === signature)) return false;
      routes.push(route);
      return true;
    }

    function sampleRoute(route, sampleCount) {
      const path = route.geometry.coordinates.map(coordinate => [coordinate[1], coordinate[0]]);
      const cumulative = [0];
      for (let index = 1; index < path.length; index += 1) {
        cumulative.push(cumulative[index - 1] + pointToSegmentMeters(path[index], path[index - 1], path[index - 1]));
      }
      const totalLength = cumulative[cumulative.length - 1];
      if (totalLength === 0) return [path[0]];
      const samples = [];
      for (let sample = 0; sample < sampleCount; sample += 1) {
        const target = totalLength * sample / Math.max(1, sampleCount - 1);
        let segment = 1;
        while (segment < cumulative.length - 1 && cumulative[segment] < target) segment += 1;
        const segmentLength = cumulative[segment] - cumulative[segment - 1];
        const ratio = segmentLength === 0 ? 0 : (target - cumulative[segment - 1]) / segmentLength;
        samples.push([
          path[segment - 1][0] + (path[segment][0] - path[segment - 1][0]) * ratio,
          path[segment - 1][1] + (path[segment][1] - path[segment - 1][1]) * ratio
        ]);
      }
      return samples;
    }

    function routeSimilarity(first, second) {
      const firstPath = routePath(first);
      const secondPathPoints = routePath(second);
      const firstSamples = sampleRoute(first, 16);
      const secondSamples = sampleRoute(second, 16);

      function sharedRatio(samples, path) {
        let shared = 0;
        samples.forEach(point => {
          for (let index = 1; index < path.length; index += 1) {
            if (pointToSegmentMeters(point, path[index - 1], path[index]) <= 30) {
              shared += 1;
              break;
            }
          }
        });
        return shared / samples.length;
      }

      return (sharedRatio(firstSamples, secondPathPoints) +
        sharedRatio(secondSamples, firstPath)) / 2;
    }

    function routePath(route) {
      return route.geometry.coordinates.map(coordinate => [coordinate[1], coordinate[0]]);
    }

    function compareRouteCost(first, second) {
      return first.distance - second.distance || first.duration - second.duration;
    }

    function selectDiverseRoutes(routes) {
      const remaining = routes.slice().sort(compareRouteCost);
      const selected = [];
      while (remaining.length > 0 && selected.length < MAX_ALTERNATIVE_ROUTES) {
        if (selected.length === 0) {
          selected.push(remaining.shift());
          continue;
        }
        const ranked = remaining.map(route => ({
          route,
          similarity: Math.max(...selected.map(existing => routeSimilarity(route, existing)))
        }));
        const diverse = ranked
          .filter(candidate => candidate.similarity <= 0.78)
          .sort((a, b) => compareRouteCost(a.route, b.route));
        const next = diverse[0] || ranked
          .filter(candidate => candidate.similarity < 0.95)
          .sort((a, b) => a.similarity - b.similarity || compareRouteCost(a.route, b.route))[0];
        if (!next) break;
        selected.push(next.route);
        remaining.splice(remaining.indexOf(next.route), 1);
      }
      return selected;
    }

    async function findFloodAvoidingRoutes(radius, currentRequest, initialRoutes) {
      const safeRoutes = [];
      initialRoutes.forEach(route => addDistinctRoute(safeRoutes, route));
      if (selectDiverseRoutes(safeRoutes).length >= MAX_ALTERNATIVE_ROUTES) {
        return { routes: selectDiverseRoutes(safeRoutes), warning: "" };
      }

      let warning = "";
      for (const extraMargin of [0, 40, 100]) {
        if (currentRequest !== requestSequence) return null;
        try {
          const routes = await requestValhallaRoutes(radius, extraMargin);
          routes.forEach(route => {
            if (isSafeFloodAvoidingRoute(route, radius)) addDistinctRoute(safeRoutes, route);
          });
          if (routes.length === 0) break;
        } catch (error) {
          warning = error.message || "Không kết nối được Valhalla.";
          console.error(error);
          break;
        }
        if (selectDiverseRoutes(safeRoutes).length >= MAX_ALTERNATIVE_ROUTES) break;
      }

      const routes = selectDiverseRoutes(safeRoutes);
      if (routes.length === 0 && warning) {
        throw new Error("Không thể tính tuyến tránh bằng Valhalla: " + warning);
      }
      return { routes, warning };
    }

    function buildGeneralAlternativePoints(route) {
      const path = route.geometry.coordinates.map(coordinate => [coordinate[1], coordinate[0]]);
      const candidates = [];
      for (const fraction of [0.35, 0.65]) {
        const pathIndex = Math.min(path.length - 1, Math.round(fraction * (path.length - 1)));
        const center = path[pathIndex];
        const approach = nearestRouteApproach(center, path);
        const [directionX, directionY] = approach.direction;
        const normalX = -directionY;
        const normalY = directionX;
        const metersPerLongitude = 111320 * Math.cos(center[0] * Math.PI / 180);
        const metersPerLatitude = 110540;
        for (const offset of [160, 320]) {
          for (const side of [-1, 1]) {
            const waypoint = [
              center[0] + side * offset * normalY / metersPerLatitude,
              center[1] + side * offset * normalX / metersPerLongitude
            ];
            candidates.push([origin, waypoint, destination]);
          }
        }
      }
      return candidates;
    }

    async function findRouteAlternatives(primaryRoute, radius, currentRequest, initialRoutes) {
      const routes = [];
      let lastError = null;
      initialRoutes.forEach(route => addDistinctRoute(routes, route));
      for (const points of buildGeneralAlternativePoints(primaryRoute)) {
        if (selectDiverseRoutes(routes).length >= MAX_ALTERNATIVE_ROUTES) break;
        if (currentRequest !== requestSequence) return null;
        try {
          const route = await requestRoute(points);
          if (isSafeRoute(route, radius)) addDistinctRoute(routes, route);
        } catch (error) {
          lastError = error;
        }
      }
      if (routes.length === 0 && lastError) throw lastError;
      return selectDiverseRoutes(routes);
    }

    function routeSummary(route, title, intersects, isPrimary, entry) {
      const result = document.createElement("div");
      result.className = "route-result" + (isPrimary && intersects ? " is-blocked" : !isPrimary ? " is-safe" : "");
      const heading = document.createElement("strong");
      const endpointFlood = route.endpointFloodStart || route.endpointFloodEnd;
      const affectedEndpoints = [
        route.endpointFloodStart ? "A" : "",
        route.endpointFloodEnd ? "B" : ""
      ].filter(Boolean).join(" và ");
      heading.textContent = title + (intersects
        ? " · Cắt vùng ngập giả định"
        : endpointFlood
          ? " · " + affectedEndpoints + " trong vùng ngập"
          : " · Không cắt vùng ngập giả định");
      result.appendChild(heading);
      const detail = document.createElement("span");
      detail.textContent = formatDistance(route.distance) + " · " + formatDuration(route.duration);
      result.appendChild(detail);
      if (!isPrimary && endpointFlood) {
        const note = document.createElement("div");
        note.className = "small";
        note.textContent = affectedEndpoints +
          " nằm trong vùng ảnh hưởng; tuyến cho phép rời/đến điểm đó rồi tránh các vùng ngập còn lại.";
        result.appendChild(note);
      }
      if (isPrimary && intersects) {
        const note = document.createElement("div");
        note.className = "small";
        note.textContent = endpointFlood
          ? "Điểm đầu/cuối nằm trong vùng ảnh hưởng; tuyến gốc không được coi là an toàn."
          : "Tuyến gốc đi qua vùng ảnh hưởng của ít nhất một điểm ngập.";
        result.appendChild(note);
      }
      const toggleLabel = document.createElement("label");
      toggleLabel.className = "route-toggle";
      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.checked = entry.visible;
      toggle.setAttribute("aria-label", "Hiện " + title + " trên bản đồ");
      entry.toggle = toggle;
      toggle.addEventListener("change", () => setRouteVisible(entry, toggle.checked, true));
      toggleLabel.append(toggle, document.createTextNode("Hiện tuyến này trên bản đồ"));
      result.appendChild(toggleLabel);
      return result;
    }

    function drawRoute(route, color, weight, opacity, dashArray, isPrimary, alternativeIndex, visible) {
      const latLngs = route.geometry.coordinates.map(coordinate => [coordinate[1], coordinate[0]]);
      const line = L.polyline(latLngs, {
        color,
        weight,
        opacity,
        lineJoin: "round",
        dashArray
      });
      if (visible) line.addTo(map);
      routeLines.push(line);
      const entry = { line, visible, isPrimary, alternativeIndex };
      routeVisibilityEntries.push(entry);
      return entry;
    }

    async function findRoutes() {
      if (!origin || !destination) {
        setStatus("Hãy đặt cả điểm đi A và điểm đến B trên bản đồ.", "error");
        return;
      }
      if (floodPoints.length === 0) {
        setStatus("Hãy thêm ít nhất một điểm ngập giả định trước khi phân tích.", "error");
        return;
      }

      const radius = Number(document.getElementById("radius").value);
      if (!Number.isFinite(radius) || radius < 10 || radius > 1000) {
        setStatus("Bán kính phải nằm trong khoảng 10–1000 m.", "error");
        return;
      }
      const routeSafetyRadius = radius + ROUTE_SAFETY_BUFFER_METERS;
      floodCircles.forEach(circle => circle.setRadius(routeSafetyRadius));
      clearRoutes();
      const currentRequest = ++requestSequence;
      resultsNode.textContent = "Đang yêu cầu tuyến đường từ OSRM…";
      setStatus("Đang tính tuyến…");

      try {
        const coordinates = [origin, destination]
          .map(point => point[1] + "," + point[0])
          .join(";");
        const url = OSRM_URL + coordinates + "?alternatives=3&steps=false&overview=full&geometries=geojson";
        const response = await fetch(url);
        if (!response.ok) throw new Error("Dịch vụ định tuyến trả về HTTP " + response.status + ".");
        const data = await response.json();
        if (currentRequest !== requestSequence) return;
        if (data.code !== "Ok" || !Array.isArray(data.routes) || data.routes.length === 0) {
          throw new Error("Không tìm thấy tuyến. Hãy chọn lại hai điểm nằm gần đường giao thông.");
        }
        if (Array.isArray(data.waypoints) &&
            data.waypoints.slice(0, 2).some(waypoint => waypoint.distance > 100)) {
          throw new Error("Điểm đi/đến cách đường OSM quá 100 m. Hãy đặt lại điểm gần đường giao thông để tuyến kết thúc đúng vị trí.");
        }

        const routes = data.routes;
        routes.forEach(route => { route.waypoints = data.waypoints || []; });
        const primary = routes[0];
        const primaryIntersections = routeFloodIntersections(primary, routeSafetyRadius);
        const primaryEndpointZones = endpointFloodZones(routeSafetyRadius, origin, destination);
        primary.endpointFloodStart = primaryEndpointZones.startInside;
        primary.endpointFloodEnd = primaryEndpointZones.endInside;
        const primaryIntersects = primaryIntersections.length > 0 ||
          primaryEndpointZones.startInside || primaryEndpointZones.endInside;
        const safeAlternatives = selectDiverseRoutes(routes.slice(1)
          .filter(route => isSafeRoute(route, routeSafetyRadius)));
        safeAlternatives.forEach(route => {
          route.endpointFloodStart = primaryEndpointZones.startInside;
          route.endpointFloodEnd = primaryEndpointZones.endInside;
        });
        const primaryEntry = drawRoute(
          primary,
          primaryIntersects ? "#c62828" : "#2463eb",
          7,
          0.95,
          primaryIntersects ? "9 7" : undefined,
          true,
          -1,
          true
        );
        routeControlsNode.hidden = false;
        resultsNode.replaceChildren(
          routeSummary(
            primary,
            primaryIntersects ? "Tuyến gốc · KHÔNG ĐI" : "Tuyến gốc",
            primaryIntersects,
            true,
            primaryEntry
          )
        );

        if (primaryIntersects) {
          setStatus("Tuyến gốc bị chắn. Đang tìm đường trên mạng đường OSM, loại trừ trực tiếp vùng ngập…");
          resultsNode.appendChild(Object.assign(document.createElement("p"), {
            className: "small",
            textContent: "Tuyến gốc màu đỏ nét đứt bị vùng ngập chắn; đang tính tuyến thay thế an toàn."
          }));
          const routeResult = await findFloodAvoidingRoutes(routeSafetyRadius, currentRequest, safeAlternatives);
          if (currentRequest !== requestSequence) return;
          const suggestions = routeResult.routes;
          if (routeResult.warning) {
            const warning = document.createElement("p");
            warning.className = "small";
            warning.textContent = "Cảnh báo: " + routeResult.warning +
              (suggestions.length > 0 ? " Các tuyến hiện trên bản đồ vẫn đã được kiểm tra an toàn." : "");
            resultsNode.appendChild(warning);
          }
          const affectedEndpoints = new Set();
          suggestions.forEach(route => {
            if (route.endpointFloodStart) affectedEndpoints.add("A");
            if (route.endpointFloodEnd) affectedEndpoints.add("B");
          });
          const endpointFloodRoute = affectedEndpoints.size > 0;
          const endpointLabel = Array.from(affectedEndpoints).join(" và ");
          if (endpointFloodRoute) {
            const note = document.createElement("p");
            note.className = "small";
            note.textContent = "Lưu ý: " + endpointLabel +
              " nằm trong vùng ảnh hưởng. Toàn tuyến được vẽ nét đứt để cảnh báo đoạn phải rời khỏi hoặc đi vào vùng đó; không thể tránh ngập ngay tại điểm đầu/cuối.";
            resultsNode.appendChild(note);
          }
          if (suggestions && suggestions.length > 0) {
            suggestions.forEach((route, index) => {
              const entry = drawRoute(
                route,
                ROUTE_COLORS[index],
                7,
                0.95,
                route.endpointFloodStart || route.endpointFloodEnd ? "7 5" : undefined,
                false,
                index,
                index === 0
              );
              resultsNode.appendChild(routeSummary(route, "Tuyến tránh " + (index + 1), false, false, entry));
            });
            setStatus(
              endpointFloodRoute
                ? "Tìm được " + suggestions.length + " tuyến; " + endpointLabel +
                  " nằm trong vùng ngập nên đoạn tại điểm đó không thể tránh."
                : "Tuyến gốc bị chắn; tìm được " + suggestions.length + " tuyến an toàn khác nhau, đã kiểm tra vùng đệm.",
              endpointFloodRoute ? "warning" : "success"
            );
          } else {
            const note = document.createElement("p");
            note.className = "small";
            const originInFlood = floodPoints.some(point =>
              pointToSegmentMeters(origin, point, point) <= routeSafetyRadius
            );
            const destinationInFlood = floodPoints.some(point =>
              pointToSegmentMeters(destination, point, point) <= routeSafetyRadius
            );
            const blockedEndpoints = [
              originInFlood ? "A" : "",
              destinationInFlood ? "B" : ""
            ].filter(Boolean).join(" và ");
            note.textContent = blockedEndpoints
              ? blockedEndpoints + " nằm trong vùng ngập; không có tuyến nào vừa rời/đến điểm đó vừa tránh được các vùng ngập còn lại. Hãy đặt lại điểm nằm ngoài vùng đỏ hoặc điều chỉnh giả định."
              : "Không tìm được tuyến an toàn trong mạng đường hiện có quanh các điểm đã đặt. Tuyến đỏ chỉ là tuyến gốc để tham khảo, không nên đi khi vùng ngập giả định.";
            resultsNode.appendChild(note);
            setStatus(
              blockedEndpoints
                ? blockedEndpoints + " nằm trong vùng ngập; hãy đặt lại điểm hoặc điều chỉnh giả định."
                : "Chưa tìm được tuyến vòng tránh an toàn; không nên dùng tuyến đỏ khi giả định vùng này bị ngập.",
              "error"
            );
          }
        } else {
          const suggestions = await findRouteAlternatives(primary, routeSafetyRadius, currentRequest, safeAlternatives);
          if (currentRequest !== requestSequence) return;
          setStatus("Tuyến gốc không giao vùng ngập. Tìm được " + suggestions.length + " phương án khác an toàn.", "success");
          suggestions.forEach((route, index) => {
            const entry = drawRoute(
              route,
              ROUTE_COLORS[index],
              6,
              0.9,
              undefined,
              false,
              index,
              index === 0
            );
            resultsNode.appendChild(routeSummary(route, "Tuyến thay thế " + (index + 1), false, false, entry));
          });
          if (suggestions.length === 0) {
            const note = document.createElement("p");
            note.className = "small";
            note.textContent = "Dịch vụ định tuyến không cung cấp phương án khác cho cặp điểm này.";
            resultsNode.appendChild(note);
          }
        }

        fitVisibleRoutes();
      } catch (error) {
        if (currentRequest !== requestSequence) return;
        console.error(error);
        const note = document.createElement("p");
        note.className = "small";
        note.textContent = error.message || "Dịch vụ định tuyến hiện không khả dụng.";
        resultsNode.appendChild(note);
        setStatus(error.message || "Dịch vụ định tuyến hiện không khả dụng.", "error");
      }
    }

    function clearFloodPoints() {
      requestSequence += 1;
      floodMarkers.forEach(marker => map.removeLayer(marker));
      floodCircles.forEach(circle => map.removeLayer(circle));
      floodMarkers.length = 0;
      floodCircles.length = 0;
      floodPoints.length = 0;
      updateSelectionSummary();
      clearRoutes();
      resultsNode.textContent = "Đặt ít nhất một điểm ngập giả định để phân tích tuyến.";
      setStatus("Đã xóa các điểm ngập giả định.");
    }

    document.getElementById("mode-origin").addEventListener("click", () => setMode("origin"));
    document.getElementById("mode-destination").addEventListener("click", () => setMode("destination"));
    document.getElementById("mode-flood").addEventListener("click", () => setMode("flood"));
    document.getElementById("place-search-form").addEventListener("submit", searchPlaces);
    document.getElementById("find-routes").addEventListener("click", findRoutes);
    document.getElementById("clear-floods").addEventListener("click", clearFloodPoints);
    document.getElementById("radius").addEventListener("input", invalidateRoutes);
    document.getElementById("show-all-routes").addEventListener("click", () => setAllRouteVisibility(true));
    document.getElementById("show-best-routes").addEventListener("click", () => setAllRouteVisibility(false));

    if (window.L) {
      map = L.map("map").setView(START_CENTER, 15);
      L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'
      }).addTo(map);
      map.on("click", event => handleMapClick([event.latlng.lat, event.latlng.lng]));
      setMode("origin");
      setStatus("Bản đồ toàn quốc đã sẵn sàng. Tìm địa điểm hoặc di chuyển bản đồ để bắt đầu.");
    } else {
      setStatus("Không tải được thư viện bản đồ. Kiểm tra kết nối internet rồi tải lại trang.", "error");
    }
