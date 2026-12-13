# Workspace browser smoke test
Install dependencies with `npm ci`. Use Python Playwright and an installed Chromium.
Use placeholder settings only:
```sh
CAREER_GOOGLE_CLIENT_ID=workspace-fixture-client.apps.googleusercontent.com \
CAREER_AUTH_ORIGIN=https://careersathee.vercel.app \
CAREER_SESSION_SECRET="$(python -c "print('fa'*32)")" \
PORT=8886 node dev-server.js
```
In a second terminal run `CHROMIUM_PATH=/path/to/chromium python tests/workspace-browser.py`.
The script mocks the Google button and tests the authenticated state with a local signed fixture. It must not be pointed at production.
