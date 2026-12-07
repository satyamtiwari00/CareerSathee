# Browser tests (optional)

These drive a real browser against a **fake** NVIDIA server. They check the app and the Mentor window,
not NVIDIA itself. Run from the project folder in four terminals (or background them):

```
node tests/browser/mock-nvidia.js                                                    # fake NVIDIA on :4010
NVIDIA_API_KEY=test NVIDIA_BASE_URL=http://127.0.0.1:4010/v1 MENTOR_RATE_LIMIT=40 PORT=3100 node server/dev-server.js
NVIDIA_API_KEY= PORT=3101 node server/dev-server.js                                  # Mentor with no key
python3 -m http.server 3102                                                          # static host, no backend
node tests/browser/ui-test.js && node tests/browser/prod-test.js
```
Needs `npm i playwright` (and a Chrome/Chromium). Screenshots are written to `tests/browser/shots/`.
