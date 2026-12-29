# Go2 Explorer

Take apart a virtual Unitree Go2 EDU in your browser. Select any of 11 systems to see what the part does, which signals it produces and what you can learn from them. No robot required.

**[Explore the Go2](https://maxihuang123-svg.github.io/go2-explorer/)** · [Download the offline edition](https://github.com/maxihuang123-svg/go2-explorer/releases/latest/download/go2-explorer-offline.zip)

## Demo

Watch the virtual Go2 walk, separate its legs to inspect the joints, then compare the LiDAR and front camera in the [field quiz](https://maxihuang123-svg.github.io/go2-explorer/#quiz).

https://github.com/user-attachments/assets/319850e0-af68-4000-8b38-dd10ec91af7f

[![Go2 Explorer showing a numbered robot and the LiDAR panel](docs/explorer.png)](https://maxihuang123-svg.github.io/go2-explorer/)

## [Take the six-question field quiz](https://maxihuang123-svg.github.io/go2-explorer/#quiz)

Which part can measure the distance to a box? Which one can show you the label? Pick a marker directly on the 3D model or choose a part with the keyboard. Each answer comes with an explanation. The final score lets you retry just the questions you missed.

[![The first field quiz question with three numbered markers on the Go2](docs/quiz.png)](https://maxihuang123-svg.github.io/go2-explorer/#quiz)

You can look up a part and come back to the same question. Reload to start a fresh round. The quiz works offline and the answer buttons still work without WebGL.

## A five-minute robotics lesson

1. Select **4D LiDAR** and turn on **Sensor view**. Compare the scanner's coverage with the front camera. What would each sensor tell you about a closed glass door?
2. Select **12 joint actuators** and choose **Separate legs**. Count the joints on one leg. Switch to the side view to inspect their arrangement.
3. In **What it can do**, play the walking animation. Watch which pairs of legs move together.
4. Open **How it works**. Trace a request from an application down to the controller and back to the sensors.

Drag to orbit and scroll to zoom. The part list and view controls also work with a keyboard. For the offline version, unzip the folder and open `index.html`. Keep the license and reference files alongside it.

## What the model shows

The exterior geometry comes from Unitree's MuJoCo model. Internal markers, sensor coverage and joint movement are illustrations. This viewer has no robot connection, live telemetry, physics simulation or control endpoint. Different Go2 packages can carry different hardware. The OpenClaw section illustrates a possible architecture. It sends no requests to a robot or assistant.

The hardware notes and learning checklist use local browser storage. Loading the demo needs only the static files. External reference links open the cited sites when you follow them.

## Build and test

Use Node.js 22 or newer and npm.

```sh
npm ci --prefer-offline
npm run build
npm start
```

Open [localhost:4173](http://127.0.0.1:4173). The hosted build is in `dist/`. The standalone version in `artifacts/offline/` embeds the robot and font so it can also run from a file.

```sh
npx playwright install chromium
npm test
```

The browser tests load the built files in isolation and exercise the model, field quiz, WebGL fallback, camera, sensors, local preferences, mobile navigation, keyboard controls and offline edition. You can point `CHROME_TEST_BINARY` at an installed Chromium executable.

- [Part descriptions and references](src/data.js) contain the teaching material.
- [Viewer](src/robot.js) handles picking, highlighting, camera controls and poses.
- [Model conversion](scripts/prepare-model.mjs) converts the original OBJ meshes and XML hierarchy into glTF. The normal build uses the checked-in GLB. To reproduce it, run `npm run rebuild-model`. This optional step retrieves the pinned inputs and checks them against the [asset manifest](public/model/provenance.json).

## Credits

This is an independent educational project. The [MIT license](LICENSE) covers the guide code. The model is adapted from [Unitree MuJoCo](https://github.com/unitreerobotics/unitree_mujoco/tree/1eb6642e3f3fdfb7fb13a9794fd6a2dd93ea0e7d/unitree_robots/go2) and retains its [BSD 3-Clause notice](public/model/LICENSE.txt). [Three.js](THREE-LICENSE.txt) and [Manrope](public/fonts/OFL.txt) retain their respective licenses.
