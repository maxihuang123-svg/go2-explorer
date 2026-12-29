export const sources = {
  product: {
    title: 'Go2 specifications & model options',
    publisher: 'Unitree',
    url: 'https://www.unitree.com/go2/',
    note: 'Current product page lists L2 LiDAR. Performance, options and firmware vary by configuration.',
  },
  lidar: {
    title: '4D LiDAR L1 user manual',
    publisher: 'Unitree',
    url: 'https://oss-global-cdn.unitree.com/static/52b72f707b304d229d4321eea223738f.pdf',
    note: 'L1: 360° × 90° field of view; nominal 0.05–30 m range with stated reflectivity conditions. Not a guarantee of useful obstacle detection at every distance.',
  },
  model: {
    title: 'Official Go2 3D model',
    publisher: 'Unitree · BSD-3-Clause',
    url: 'https://github.com/unitreerobotics/unitree_mujoco/tree/1eb6642e3f3fdfb7fb13a9794fd6a2dd93ea0e7d/unitree_robots/go2',
    note: 'Official meshes and articulated structure. Internal markers and coverage graphics are explanatory, not service drawings. Revision 1eb6642.',
  },
  sdk: {
    title: 'SDK2 Python',
    publisher: 'Unitree',
    url: 'https://github.com/unitreerobotics/unitree_sdk2_python',
    note: 'Official Python interface and examples. Confirm the supported SDK and robot firmware together before development.',
  },
  sport: {
    title: 'High-level motion interface',
    publisher: 'Unitree · SDK2',
    url: 'https://github.com/unitreerobotics/unitree_sdk2_python/blob/master/unitree_sdk2py/go2/sport/sport_client.py',
    note: 'SportClient defines motion requests. Method presence does not prove support on every robot or firmware.',
  },
  low: {
    title: 'LowState message definition',
    publisher: 'Unitree · SDK2',
    url: 'https://github.com/unitreerobotics/unitree_sdk2_python/blob/master/unitree_sdk2py/idl/unitree_go/msg/dds_/_LowState_.py',
    note: 'Telemetry fields include IMU, motor state, battery management, raw and estimated foot forces. A field can exist even when a sensor is not fitted.',
  },
  motor: {
    title: 'MotorState message definition',
    publisher: 'Unitree · SDK2',
    url: 'https://github.com/unitreerobotics/unitree_sdk2_python/blob/master/unitree_sdk2py/idl/unitree_go/msg/dds_/_MotorState_.py',
    note: 'Joint angle q, velocity dq, estimated torque tau_est and temperature are distinct signals.',
  },
  state: {
    title: 'SportModeState message definition',
    publisher: 'Unitree · SDK2',
    url: 'https://github.com/unitreerobotics/unitree_sdk2_python/blob/master/unitree_sdk2py/idl/unitree_go/msg/dds_/_SportModeState_.py',
    note: 'Body state estimates include position, velocity, gait and body height. These are not automatically a persistent map location.',
  },
  ros: {
    title: 'ROS 2 interface',
    publisher: 'Unitree',
    url: 'https://github.com/unitreerobotics/unitree_ros2',
    note: 'DDS/CycloneDDS communication, message definitions and examples. A middleware interface is not a complete autonomous navigation stack.',
  },
  sim: {
    title: 'MuJoCo simulation',
    publisher: 'Unitree',
    url: 'https://github.com/unitreerobotics/unitree_mujoco',
    note: 'Useful for controller experiments. The repository describes low-level support; not a full replica of the camera, LiDAR and every stock service.',
  },
  claw: {
    title: 'What OpenClaw does',
    publisher: 'OpenClaw',
    url: 'https://docs.openclaw.ai/help/faq/what-is-openclaw',
    note: 'This guide interprets OpenClaw as the self-hosted assistant framework at openclaw.ai.',
  },
  tools: {
    title: 'Tools, skills & plugins',
    publisher: 'OpenClaw',
    url: 'https://docs.openclaw.ai/tools',
    note: 'Tools are callable actions; skills provide instructions; plugins add runtime capabilities.',
  },
  plugin: {
    title: 'Plugin tools & commands',
    publisher: 'OpenClaw',
    url: 'https://docs.openclaw.ai/plugins/sdk-overview/tools-and-commands',
    note: 'Official extension points for agent-callable tools. The Go2 bridge in this guide is a proposed custom component.',
  },
  stability: {
    title: 'Plugin SDK compatibility',
    publisher: 'OpenClaw',
    url: 'https://docs.openclaw.ai/plugins/sdk-overview',
    note: 'Plugin APIs are experimental. Pin and test the installed OpenClaw version before implementing a bridge.',
  },
};

export const parts = [
  {
    id: 'lidar',
    number: '01',
    title: '4D LiDAR',
    short: 'Distance & shape',
    category: 'Perception',
    icon: 'radar',
    tag: 'Generation unconfirmed',
    pos: [0.293, 0, -0.055],
    intro:
      'The robot’s range scanner. It samples distances to surfaces and builds a 3D picture of nearby geometry.',
    does: 'Helps software find walls, obstacles and free space. Repeated scans can support a map and the robot’s position within it.',
    limit:
      'A point cloud does not name objects or plan a route by itself. Glass, dark surfaces, occlusion and blind spots still matter.',
    signals:
      '3D point cloud: many points with x, y and z coordinates. “4D” in Unitree’s L1 description means 3D position plus grayscale intensity—not four spatial dimensions.',
    connection:
      'A custom perception service would turn point clouds into useful facts for OpenClaw, such as “path blocked.” Do not send raw scans into a language model as a motion-control loop.',
    specs: [
      ['Horizontal view', '360°'],
      ['L1 vertical view', '90°'],
      ['Current L2 listing', '96° vertical'],
      ['Shown coverage', 'Schematic'],
    ],
    sources: ['lidar', 'product'],
  },
  {
    id: 'camera',
    number: '02',
    title: 'Front camera',
    short: 'Images & appearance',
    category: 'Perception',
    icon: 'camera',
    tag: 'Standard hardware',
    pos: [0.32, 0, 0.03],
    intro:
      'The wide-angle front camera provides images: the appearance of a scene, rather than laser distances.',
    does: 'Feeds a visual application that can inspect a scene or identify objects, if you supply a suitable vision model and accessible image stream.',
    limit:
      'The standard HD camera is not automatically a depth camera. Image access, resolution and transport depend on the robot’s services and firmware.',
    signals:
      'Image frames. Detection labels, descriptions and visual memory are outputs of additional software, not the sensor itself.',
    connection:
      'Start with a read-only “describe what the robot sees” tool. Capture a frame through a verified camera interface, then let a vision model interpret it.',
    specs: [
      ['View direction', 'Forward'],
      ['Output', 'Image frames'],
      ['Depth camera', 'Separate option'],
    ],
    sources: ['product', 'sdk'],
  },
  {
    id: 'imu',
    number: '03',
    title: 'Body IMU',
    short: 'Orientation & motion',
    category: 'Perception',
    icon: 'axis',
    tag: 'Internal · approximate location',
    pos: [-0.025, 0, 0.042],
    intro:
      'An inertial measurement unit measures acceleration and rotation. It helps the robot understand how its body is moving.',
    does: 'Supplies feedback used to estimate tilt and body motion. The motion controller combines this with other feedback to keep its balance.',
    limit:
      'An IMU does not tell the robot where it is in a room. Position estimates drift without other information. The body IMU and LiDAR’s own IMU are distinct.',
    signals:
      'Acceleration, angular velocity and estimated orientation through the IMU state. Orientation describes attitude, not obstacle distances.',
    connection:
      'Summarize orientation and operating state for OpenClaw. Keep fast stabilization in Unitree’s controller.',
    specs: [
      ['Measures', 'Acceleration & rotation'],
      ['Used for', 'Body-state estimation'],
      ['Location marker', 'Schematic'],
    ],
    sources: ['low', 'model', 'lidar'],
  },
  {
    id: 'motors',
    number: '04',
    title: '12 joint actuators',
    short: 'Movement & joint feedback',
    category: 'Movement',
    icon: 'joint',
    tag: '3 per leg',
    pos: [0.1934, -0.142, 0],
    intro:
      'Each leg has three powered joints: one swings the leg sideways, one moves the thigh, and one bends the knee.',
    does: 'Turns electrical power into movement. Joint feedback reports angle, speed, estimated torque and temperature.',
    limit:
      'High-level walking and direct joint control are different interfaces. Direct control makes your own controller responsible for stable motion.',
    signals:
      'MotorState exposes q (angle), dq (speed), tau_est (estimated torque) and temperature. Estimated torque is not a direct force measurement at the foot.',
    connection:
      'For an assistant integration, request bounded actions through SportClient. Do not expose raw joint commands to the assistant.',
    specs: [
      ['Powered joints', '12'],
      ['Per leg', '3'],
      ['Peak quoted torque', 'Up to 45 N·m*'],
    ],
    footnote:
      '*Product maximum for the strongest joint; not a continuous rating or the rating of all 12 motors.',
    sources: ['motor', 'sport', 'model', 'product'],
  },
  {
    id: 'feet',
    number: '05',
    title: 'Feet & contact',
    short: 'Ground contact',
    category: 'Movement',
    icon: 'foot',
    tag: 'Force sensors depend on package',
    pos: [0.1934, -0.142, -0.29],
    intro:
      'The feet are the robot’s contact points with the ground. Foot contact information helps a controller reason about support and loading.',
    does: 'Provides traction and support. If physical foot-force sensors are fitted, measured contact forces add another source of feedback.',
    limit:
      'The SDK contains both foot_force and foot_force_est fields. Their presence does not prove your robot has physical force sensors, or that readings are valid.',
    signals:
      'Four contact or force-related values can appear in state messages. Verify physical hardware and compare valid measurements with estimates.',
    connection:
      'Expose verified support and fault summaries, rather than assuming every telemetry field is a trustworthy sensor.',
    specs: [
      ['Contact points', '4'],
      ['Physical force sensing', 'Unconfirmed'],
      ['Estimated force', 'Separate field'],
    ],
    sources: ['low', 'product', 'state'],
  },
  {
    id: 'battery',
    number: '06',
    title: 'Battery & power',
    short: 'Energy & battery state',
    category: 'Systems',
    icon: 'battery',
    tag: 'Capacity unconfirmed',
    pos: [-0.085, 0, 0.07],
    intro:
      'A removable smart battery powers the robot. Its battery-management system reports operating information.',
    does: 'Stores energy and supplies the motors and electronics. Battery state lets your application decide whether a task can continue.',
    limit:
      'Battery life depends on movement, load, temperature and battery health. A headline endurance figure is not a mission guarantee.',
    signals:
      'BMS state and power-related telemetry. Verify charge, temperature and faults on your installed battery and firmware.',
    connection:
      'Let OpenClaw read a concise battery summary. A robot bridge should independently reject a task when battery or fault conditions require it.',
    specs: [
      ['Listed standard pack', '8,000 mAh'],
      ['Long-life option', '15,000 mAh'],
      ['Your fitted pack', 'Not yet confirmed'],
    ],
    sources: ['product', 'low'],
  },
  {
    id: 'compute',
    number: '07',
    title: 'Onboard control',
    short: 'The robot’s motion system',
    category: 'Systems',
    icon: 'chip',
    tag: 'Compute options',
    pos: [0.045, 0, 0.005],
    intro:
      'The Go2 has onboard control electronics. An optional Jetson expansion can run extra software alongside the controller.',
    does: 'Runs the robot’s built-in services and motion control. Those services translate supported movement requests into coordinated leg motion.',
    limit:
      'An EDU development interface does not guarantee arbitrary access to, or spare resources on, the built-in control computer.',
    signals:
      'High-level requests enter a service; state estimates and joint telemetry return to the developer application.',
    connection:
      'Use an external computer for OpenClaw and your custom bridge. A Jetson could later host additional applications, but this design does not require one.',
    specs: [
      ['Built-in controller', 'Present'],
      ['Jetson expansion', 'Optional'],
      ['Proposed AI host', 'External computer'],
    ],
    sources: ['sdk', 'sport', 'ros'],
  },
  {
    id: 'ports',
    number: '08',
    title: 'Development connection',
    short: 'The route into the SDK',
    category: 'Systems',
    icon: 'plug',
    tag: 'Connector location is schematic',
    pos: [-0.19, -0.06, 0.045],
    intro:
      'Your development computer needs a supported network connection to communicate with the robot’s SDK services.',
    does: 'Carries requests and telemetry between the developer computer and Go2. Unitree’s interfaces use DDS-based communication.',
    limit:
      'A cable or network link alone does not grant every service. Confirm the actual connectors, interface, addresses, firmware and permissions for your EDU.',
    signals:
      'DDS state messages and service requests. Use the network interface connected to the robot when configuring the SDK.',
    connection:
      'The external bridge is the only component that needs to understand the robot interface. OpenClaw calls a small set of typed bridge actions.',
    specs: [
      ['Transport family', 'DDS / CycloneDDS'],
      ['Exact connectors', 'Inspect your EDU'],
      ['Location shown', 'Approximate'],
    ],
    sources: ['sdk', 'ros'],
  },
  {
    id: 'wireless',
    number: '09',
    title: 'Wireless & following',
    short: 'Connectivity & remote input',
    category: 'Systems',
    icon: 'wifi',
    tag: 'Features depend on package',
    pos: [-0.145, 0.04, 0.055],
    intro:
      'Wireless connections support different jobs, from app interaction to remote control. They are separate from the robot understanding a task.',
    does: 'The Go2 product family lists Wi-Fi and Bluetooth; tracking modules and cellular features vary with the package and region.',
    limit:
      'Person following is not the same as identifying a specific person with a camera. Do not assume cellular, GPS or side-following modules are fitted.',
    signals:
      'Network connectivity and supported remote input. The quality of a wireless link can change while the robot is moving.',
    connection:
      'A bridge needs a heartbeat and command timeout. Losing the assistant or network must not leave a movement request running indefinitely.',
    specs: [
      ['Wi-Fi family listing', 'Wi-Fi 6'],
      ['Cellular / tracking', 'Verify package'],
      ['Assistant access', 'Custom bridge'],
    ],
    sources: ['product', 'low'],
  },
  {
    id: 'chassis',
    number: '10',
    title: 'Body & payload',
    short: 'Structure & mounting',
    category: 'Movement',
    icon: 'box',
    tag: 'Official exterior geometry',
    pos: [-0.16, 0.06, -0.015],
    intro:
      'The body carries the battery, electronics and leg attachments. Its shape is shown using Unitree’s official model assets.',
    does: 'Provides the structure for the robot and any properly mounted research payload.',
    limit:
      'Payload location changes balance and inertia. A maximum load figure does not mean the robot retains every gait or its unloaded endurance.',
    signals:
      'The model is a geometric reference, not a service manual. It does not expose exact internal packaging or a dimensioned mounting pattern.',
    connection:
      'Starting with an external computer keeps extra compute weight off the robot. Any later onboard hardware needs mechanical and power planning.',
    specs: [
      ['Standing envelope', '70 × 31 × 40 cm'],
      ['Listed mass', 'About 15 kg'],
      ['Internal markers', 'Approximate'],
    ],
    sources: ['model', 'product'],
  },
  {
    id: 'light',
    number: '11',
    title: 'Front light',
    short: 'Illumination',
    category: 'Perception',
    icon: 'light',
    tag: 'Standard hardware',
    pos: [0.305, -0.018, 0.058],
    intro:
      'The front lamp illuminates the area ahead of the robot. It is an output device, not a distance or vision sensor.',
    does: 'Can improve visibility in a dim scene. How an application controls it depends on the available robot service.',
    limit:
      'A lamp does not give the camera depth perception and does not solve reflective or transparent-surface limitations for LiDAR.',
    signals: 'An actuator or service setting, rather than a stream of measurements.',
    connection:
      'Treat lighting as an optional bridge action only after its actual control interface is verified.',
    specs: [
      ['Device type', 'Output'],
      ['Direction', 'Forward'],
      ['Control access', 'Verify service'],
    ],
    sources: ['product'],
  },
];

export const capabilities = [
  {
    id: 'walk',
    title: 'Walk & turn',
    icon: 'walk',
    status: 'Built-in controller',
    motion: 'walk',
    part: 'motors',
    intro: 'A high-level request specifies body velocity; the stock controller coordinates the legs.',
    detail:
      'SportClient.Move(vx, vy, vyaw) requests forward speed, lateral speed and yaw rate. It is not a “walk to this room” command. A bridge must bound request duration, check state and stop on timeout.',
    example: '“Move slowly forward for a short, bounded interval.”',
    sources: ['sport'],
  },
  {
    id: 'stand',
    title: 'Stand & crouch',
    icon: 'axis',
    status: 'Built-in controller',
    motion: 'crouch',
    part: 'motors',
    intro: 'Supported posture requests let the robot stand up, stand down or maintain a balanced stance.',
    detail:
      'StandUp, StandDown and BalanceStand are separate SDK requests. The animation here illustrates joint relationships; it is not a dynamics simulation or a replay of a real Go2.',
    example: '“Show me how the joints change with body height.”',
    sources: ['sport', 'model'],
  },
  {
    id: 'avoid',
    title: 'Perceive obstacles',
    icon: 'radar',
    status: 'Verify mode & firmware',
    motion: null,
    part: 'lidar',
    intro:
      'Range data can support obstacle detection and avoidance, with the appropriate operating mode and software.',
    detail:
      'A distance sensor is only one part of avoidance. Your custom movement path must confirm which avoidance service is active. A motion command must not be assumed to enforce obstacle avoidance.',
    example: '“Is there an obstacle in the intended direction?”',
    sources: ['product', 'sport'],
  },
  {
    id: 'mapping',
    title: 'Map & navigate',
    icon: 'map',
    status: 'Additional software / setup',
    motion: null,
    part: 'lidar',
    intro: 'Mapping, localization and route planning are separate steps above sensing and basic movement.',
    detail:
      'Unitree advertises app-based mapping functions. A custom OpenClaw “go to kitchen” tool still needs a verified map, localization, planner and execution interface. The basic SDK and ROS 2 interface do not automatically supply that complete stack.',
    example: '“Go to a named waypoint” — after a navigation stack exists.',
    sources: ['product', 'ros'],
  },
  {
    id: 'vision',
    title: 'See & describe',
    icon: 'camera',
    status: 'Your vision application',
    motion: null,
    part: 'camera',
    intro: 'Images can be interpreted by a vision model on an external computer.',
    detail:
      'Start by verifying image access, then capture a still frame and produce a description. Image interpretation should return observations with uncertainty, not immediate unvalidated movement.',
    example: '“Describe the objects in front of you.”',
    sources: ['product', 'sdk'],
  },
  {
    id: 'carry',
    title: 'Carry equipment',
    icon: 'box',
    status: 'Mounting & load dependent',
    motion: null,
    part: 'chassis',
    intro: 'The body can carry a research payload within the limits of the specific configuration.',
    detail:
      'Confirm rated payload, mounting and power access on your EDU. Weight distribution matters as much as total mass. Re-test balance and endurance after any payload change.',
    example: '“Mount a small sensor” — after mechanical and power checks.',
    sources: ['product'],
  },
  {
    id: 'advanced',
    title: 'Advanced movements',
    icon: 'joint',
    status: 'Model & firmware dependent',
    motion: null,
    part: 'motors',
    intro: 'The SDK exposes additional motions and gaits, but availability differs across configurations.',
    detail:
      'A published SDK method does not prove that a particular Go2 supports it. Advanced actions are outside the proposed initial OpenClaw tool set.',
    example: 'Use the capabilities actually reported and tested on your robot.',
    sources: ['sport'],
  },
  {
    id: 'voice',
    title: 'Conversation & tasks',
    icon: 'chat',
    status: 'OpenClaw + custom bridge',
    motion: null,
    part: 'compute',
    intro: 'An external assistant can translate a request into a small set of verified robot tools.',
    detail:
      'OpenClaw supplies assistant sessions and tools. Robot perception, task execution, approval, timeout and state checks must be implemented by the integration. Microphones, speakers and stock voice features are package-dependent. This example uses a separate computer.',
    example: '“What can you see, and how much battery remains?”',
    sources: ['claw', 'tools', 'product'],
  },
];

export const layers = [
  {
    id: 'application',
    title: 'Your application',
    subtitle: 'Task meaning',
    icon: 'chat',
    body: 'OpenClaw and your custom software decide what a request means. This layer handles conversation, planning and reporting, not millisecond-by-millisecond leg motion.',
    example: '“Check the hallway” → request observations, then choose an allowed next step.',
    sources: ['claw', 'tools'],
  },
  {
    id: 'bridge',
    title: 'Your robot bridge',
    subtitle: 'Rules & translation',
    icon: 'plug',
    body: 'A custom service converts typed, validated requests into supported SDK calls. It checks telemetry freshness, operating state, bounds and cancellation, and summarizes feedback.',
    example: 'Illustrative tool: robot_status() → validated battery and operating-state summary.',
    sources: ['plugin', 'sdk'],
  },
  {
    id: 'controller',
    title: 'Unitree motion services',
    subtitle: 'Coordination & balance',
    icon: 'chip',
    body: 'Supported high-level requests go to the robot’s stock controller. It coordinates the joints and uses feedback to execute movement.',
    example:
      'SportClient handles supported high-level motion requests. Support and semantics must be tested on your firmware.',
    sources: ['sport', 'state'],
  },
  {
    id: 'hardware',
    title: 'Actuators & sensors',
    subtitle: 'Physical feedback',
    icon: 'joint',
    body: 'Motors apply joint torques. Encoders, IMU, battery telemetry and other fitted sensors report physical state. Measurements and state estimates are different.',
    example: 'Motor angle q differs from estimated torque tau_est and from a measured foot force.',
    sources: ['motor', 'low'],
  },
];

export const glossary = [
  ['Actuator', 'A device that turns a command into physical action, such as a joint motor.'],
  ['Encoder', 'A sensor that reports the position of a joint or rotating shaft.'],
  ['IMU', 'Inertial measurement unit: acceleration and rotation sensing for body-motion estimates.'],
  ['LiDAR', 'Laser ranging: measuring distances and assembling them into a spatial scan.'],
  ['Point cloud', 'A collection of measured 3D points. Geometry, rather than an ordinary photograph.'],
  ['Odometry', 'An estimate of how the robot has moved. Errors can accumulate over time.'],
  ['SLAM', 'Simultaneous localization and mapping: estimating a map and the robot’s location together.'],
  ['Localization', 'Estimating where the robot is within a known reference, such as a saved map.'],
  ['Planner', 'Software that selects a route or sequence of motions toward a goal.'],
  ['SDK', 'A software development kit: APIs and examples for writing your own applications.'],
  ['DDS', 'Data Distribution Service: middleware for exchanging structured robot messages.'],
  [
    'ROS 2',
    'Robotics software middleware and tools. A connection layer and ecosystem, not a complete robot intelligence.',
  ],
  [
    'High-level control',
    'Requesting a body action while an existing controller manages the individual joints.',
  ],
  [
    'Low-level control',
    'Commanding individual joints, requiring a controller that handles stable physical behavior.',
  ],
  [
    'Tool / skill / plugin',
    'In OpenClaw: a callable action / instructions for using capabilities / code that adds capabilities.',
  ],
];

export const tasks = [
  ['hardware', 'Identify the fitted LiDAR generation and battery from the robot’s labels.'],
  ['sensors', 'Understand the difference between images, distances, inertial data and estimates.'],
  ['control', 'Explain why high-level motion differs from direct joint control.'],
  ['network', 'Confirm the supported development connection and firmware for this EDU.'],
  ['read', 'Plan a first read-only bridge tool for verified robot status.'],
  ['camera', 'Plan a camera snapshot tool before adding movement.'],
  ['motion', 'Define bounded motion, cancellation, link-loss behavior and a physical stop procedure.'],
  ['navigation', 'Treat named destinations as a later navigation project, with map and localization.'],
];
