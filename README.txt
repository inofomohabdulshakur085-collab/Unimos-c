Fluxmos Pro — MVP

Files included:
- index.html
- style.css
- app.js
- mock/ws-mock.js

Usage:
- Open index.html in a modern browser (served over http recommended).
- Use Mock Mode for instant data.
- To connect to a real server, uncheck Mock Mode and click Connect (ws://localhost:8080/telemetry recommended).
- Record sessions and Export CSV for offline analysis.

Integration tips:
- Unity: use the TelemetrySender.cs script to emit JSON telemetry objects to the WebSocket server.
- Security: if using in studio, run WS over wss and add authentication.
