export const districtIds = [
  'nexus', 'quantum', 'roboforge', 'green', 'neuralink', 'skyport', 'shield', 'orbital',
] as const

export type DistrictId = typeof districtIds[number]
export type Coordinate = readonly [x: number, z: number]

export interface District {
  id: DistrictId
  number: string
  name: string
  category: string
  color: string
  position: Coordinate
  entrance: Coordinate
  markerHeight: number
  landmark: string
  summary: string
  overview: string
  innovations: string[]
  applications: string
  benefits: string
  challenges: string
  history: string
  future: string
  lab: string
  sources: { title: string; url: string }[]
  related: DistrictId[]
}

export const districts: District[] = [
  {
    id: 'nexus', number: '01', name: 'Nexus AI', category: 'Artificial intelligence', color: '#53efff',
    position: [-78, -78], entrance: [-78, -56], markerHeight: 77, landmark: 'Cognition Spire',
    summary: 'Look inside the systems that learn from data.',
    overview: 'Machine learning fits a model to examples so it can make predictions on new inputs. Deep learning uses many layers of transformations. A generative model can produce new text, images or other outputs by learning patterns in training data.',
    innovations: ['Neural networks combine weighted inputs and nonlinear transformations.', 'Generative models learn patterns that can be used to synthesize new outputs.', 'Evaluation compares predictions with held-out data and measures failures across groups.'],
    applications: 'Spam filters, accessibility tools, document search and visual inspection already use machine learning. People still need to verify important outputs.',
    benefits: 'Models can recognize patterns in large collections of data and help people work through repetitive tasks.',
    challenges: 'Skewed training data can produce uneven performance. Generative systems can deliver plausible errors, and the data they learn from can raise privacy and copyright questions.',
    history: 'Early AI systems often used hand-written rules. Statistical learning and later deep neural networks made it practical to learn many tasks directly from examples.',
    future: 'In Cybercity, the fictional Cognition Spire coordinates transit and power through publicly audited models. Such citywide coordination would require governance, reliable sensors and human oversight.',
    lab: 'Neural network console',
    sources: [
      { title: 'Google · Machine Learning Crash Course', url: 'https://developers.google.com/machine-learning/crash-course' },
      { title: 'NIST · AI Risk Management Framework', url: 'https://www.nist.gov/itl/ai-risk-management-framework' },
    ],
    related: ['roboforge', 'shield', 'skyport'],
  },
  {
    id: 'quantum', number: '02', name: 'Quantum Core', category: 'Quantum computing', color: '#bb8dff',
    position: [0, -78], entrance: [0, -53], markerHeight: 48, landmark: 'Coherence Reactor',
    summary: 'Measure a qubit and see how probability changes.',
    overview: 'A classical bit represents 0 or 1. A qubit can be described by complex amplitudes for both outcomes. Their squared magnitudes give probabilities when measured in the corresponding basis. Entangled qubits have a joint state that cannot be expressed as separate states for each qubit.',
    innovations: ['Quantum gates change amplitudes and relative phases.', 'Interference lets amplitudes reinforce or cancel.', 'Error correction encodes a logical qubit across multiple physical degrees of freedom.'],
    applications: 'Researchers use quantum devices to study algorithms, characterize hardware and explore small quantum simulations. Broad, fault-tolerant practical advantage remains an open engineering goal.',
    benefits: 'Some algorithms can exploit interference and structure to solve specific kinds of problems with fewer computational steps.',
    challenges: 'Noise, decoherence, control precision and error-correction overhead constrain the useful depth and scale of current devices.',
    history: 'Ideas for simulating quantum physics with quantum systems emerged in the 1980s. The 1990s brought algorithms illustrating why the model could matter.',
    future: 'The Coherence Reactor is a fictional city research hub. Larger fault-tolerant devices could help scientists simulate selected materials and molecules if the algorithms and hardware reach the necessary scale.',
    lab: 'Qubit workbench',
    sources: [
      { title: 'IBM Quantum Learning · Single systems', url: 'https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/single-systems/quantum-information' },
      { title: 'IBM Quantum Learning · Multiple systems', url: 'https://quantum.cloud.ibm.com/learning/en/courses/basics-of-quantum-information/multiple-systems/quantum-information' },
    ],
    related: ['nexus', 'shield', 'orbital'],
  },
  {
    id: 'roboforge', number: '03', name: 'Roboforge', category: 'Robotics & automation', color: '#ffab61',
    position: [78, -78], entrance: [78, -53], markerHeight: 35, landmark: 'Assembly Foundry',
    summary: 'Take control of an articulated manufacturing arm.',
    overview: 'Robots sense their environment, compute actions and move with actuators. In a factory, a programmable arm can repeat precise motions while fixtures, tools and safety systems shape the task.',
    innovations: ['Encoders report joint position to feedback controllers.', 'Machine vision helps robots locate parts for inspection or picking.', 'Torque sensing and monitored speed can support collaborative tasks.'],
    applications: 'Industrial robots weld, paint, palletize and inspect. Service robots support deliveries, cleaning and laboratory workflows.',
    benefits: 'Robots can take on repetitive or hazardous movements and make certain manufacturing processes more consistent.',
    challenges: 'Real deployments require calibration, safe workspaces, maintenance and training. Changing parts or layouts may require reprogramming and fresh safety assessment.',
    history: 'Programmable manipulators became a feature of factory automation in the 1960s. Later controllers and sensors expanded the range of tasks and workspaces.',
    future: 'The fictional foundry uses modular robotic cells to repair the city’s vehicles and infrastructure. Adaptable tooling and reliable inspection would be essential at that scale.',
    lab: 'Robotic arm control',
    sources: [{ title: 'International Federation of Robotics · Industrial robots', url: 'https://ifr.org/industrial-robots' }],
    related: ['nexus', 'green', 'skyport'],
  },
  {
    id: 'green', number: '04', name: 'Green Grid', category: 'Renewable energy', color: '#6afaaa',
    position: [-78, 0], entrance: [-78, 24], markerHeight: 56, landmark: 'Verdant Exchange',
    summary: 'Balance solar and wind generation against city demand.',
    overview: 'Solar photovoltaics convert light into electricity. Wind turbines extract energy from moving air. Their output varies, so a grid balances supply and demand with storage, transmission, flexible use and other generation.',
    innovations: ['Battery systems store energy for use at other times.', 'Inverters convert DC generation into grid-compatible AC.', 'Flexible demand shifts some electricity use to hours of abundant supply.'],
    applications: 'Rooftop solar, utility-scale wind and grid batteries already contribute to electricity systems, sometimes alongside demand-response programs.',
    benefits: 'Solar and wind produce electricity without burning fuel on site. Their lifecycle impacts depend on manufacturing, land use and the local conditions.',
    challenges: 'Fossil plants can often dispatch on demand but emit greenhouse gases and other pollution. Wind and solar availability changes with weather and time, making balancing and grid planning important.',
    history: 'Wind has powered mechanical work for centuries. Modern wind generators, silicon photovoltaics and battery storage grew out of distinct developments in engineering and materials science.',
    future: 'Verdant Exchange is a fictional district with rooftop growing, distributed energy and storage. Its ability to stay powered during long periods of poor weather would depend on the wider grid.',
    lab: 'Renewable dispatch simulator',
    sources: [{ title: 'IEA · Renewables and low-emissions fuels', url: 'https://www.iea.org/energy-system/renewables-and-low-emissions-fuels' }],
    related: ['skyport', 'nexus', 'roboforge'],
  },
  {
    id: 'neuralink', number: '05', name: 'Neuralink City', category: 'Immersive technology', color: '#ff72bc',
    position: [78, 0], entrance: [78, 23], markerHeight: 52, landmark: 'Parallax Lab',
    summary: 'Compare screen overlays with world-anchored interfaces.',
    overview: 'Virtual reality presents a computer-generated environment, while augmented reality adds digitally generated information to a view of the real world. World-anchored overlays require a changing estimate of where the viewer and scene are relative to one another.',
    innovations: ['Positional tracking estimates the viewer’s pose.', 'Anchors keep virtual content registered to a location as the camera moves.', 'Brain–computer interfaces are a separate research area that translates measured neural signals into device input.'],
    applications: 'Immersive systems support training, design reviews and assisted maintenance. Some clinical BCI research focuses on communication or device control for people with paralysis.',
    benefits: 'Spatial overlays can put instructions next to the object they refer to. Virtual practice can help people rehearse tasks in controlled environments.',
    challenges: 'Tracking drift, latency, discomfort, accessibility and the sensitivity of spatial or physiological data affect real use.',
    history: 'Head-mounted displays predate consumer VR. Better screens, motion sensors and computer vision helped modern immersive devices become more practical.',
    future: 'Parallax Lab is a fictional civic design studio for shared spatial interfaces. Neuralink City is an original district with no affiliation to any company.',
    lab: 'Augmented reality viewport',
    sources: [
      { title: 'Immersive Web Working Group · WebXR', url: 'https://immersiveweb.dev/' },
      { title: 'FDA · Implanted brain–computer interface device guidance', url: 'https://www.fda.gov/regulatory-information/search-fda-guidance-documents/implanted-brain-computer-interface-bci-devices-patients-paralysis-or-amputation-non-clinical-testing' },
    ],
    related: ['nexus', 'roboforge', 'shield'],
  },
  {
    id: 'skyport', number: '06', name: 'Skyport', category: 'Autonomous transport', color: '#78aaff',
    position: [-78, 78], entrance: [-78, 102], markerHeight: 39, landmark: 'Aero Terminal',
    summary: 'Explore how vehicle spacing affects a transit network.',
    overview: 'An automated vehicle uses sensors, localization, perception, planning and controls to perform a driving task. The conditions under which a system is designed to operate can limit where and when it is usable.',
    innovations: ['Sensor fusion combines measurements from cameras, radar or lidar where fitted.', 'Planning selects a path consistent with traffic rules and physical limits.', 'Electric propulsion uses a motor and stored electrical energy.'],
    applications: 'Driver assistance is common in production cars. Some higher-automation services operate in selected areas and conditions.',
    benefits: 'Automation can support repeatable transit operations. Electric vehicles have no tailpipe exhaust during operation.',
    challenges: 'Unusual events, adverse weather, road works, charging needs, accessibility and safe handoffs all affect deployment.',
    history: 'Driver assistance evolved from functions such as cruise control and emergency braking toward systems that handle more of a driving task.',
    future: 'Skyport’s mixed ground and air traffic is fictional. Real urban air transport would need safe separation, usable airspace, emergency planning and suitable infrastructure.',
    lab: 'Traffic operations desk',
    sources: [{ title: 'NHTSA · Automated vehicle safety', url: 'https://www.nhtsa.gov/vehicle-safety/automated-vehicle-safety' }],
    related: ['nexus', 'green', 'orbital'],
  },
  {
    id: 'shield', number: '07', name: 'Cyber Shield', category: 'Cybersecurity & privacy', color: '#ff657b',
    position: [0, 78], entrance: [0, 102], markerHeight: 46, landmark: 'Sentinel Citadel',
    summary: 'Practice stronger authentication and access decisions.',
    overview: 'Security protects systems and information from unauthorized access, alteration or disruption. Authentication checks identity, authorization controls what an identity can do, and encryption helps protect data from reading without the appropriate key.',
    innovations: ['Passkeys use public-key authentication and can resist common phishing flows.', 'Least privilege grants only the access needed for a task.', 'Encryption, monitoring and recovery address different parts of defense.'],
    applications: 'Account sign-in, health records, private messaging and connected infrastructure use layers of protection to reduce risk.',
    benefits: 'Good defenses help people retain control over their accounts and give operators ways to detect, contain and recover from incidents.',
    challenges: 'Credential reuse, confusing interfaces, excessive data collection and slow recovery can undermine otherwise sound defenses.',
    history: 'As shared systems and networks grew, access controls and cryptographic protocols developed alongside operational practices such as patching and incident response.',
    future: 'Sentinel Citadel’s network is fictional. Real cities could adopt stronger authentication and segment services with careful attention to oversight and privacy.',
    lab: 'Credential & access lab',
    sources: [{ title: 'NIST · Authentication and authenticator management', url: 'https://pages.nist.gov/800-63-4/sp800-63b.html' }],
    related: ['quantum', 'nexus', 'neuralink'],
  },
  {
    id: 'orbital', number: '08', name: 'Orbital Gate', category: 'Space exploration', color: '#c9e1ff',
    position: [78, 78], entrance: [78, 103], markerHeight: 77, landmark: 'Horizon Launch Tower',
    summary: 'Change a satellite’s altitude and see its orbital period.',
    overview: 'An Earth satellite stays in orbit because it moves sideways as gravity continually bends its path. Orbit geometry determines where it travels, how long a revolution takes and what it can observe or communicate with.',
    innovations: ['Ground stations exchange data over radio links.', 'Earth observation payloads measure light or radio reflections.', 'Orbit selection trades coverage, resolution, latency and launch energy.'],
    applications: 'Weather monitoring, navigation, broadband and Earth science use satellites in different orbits.',
    benefits: 'Satellites can observe large areas repeatedly and link places with limited ground infrastructure.',
    challenges: 'Launch and operations require planning for debris, safe end-of-life disposal, fuel, radiation and reliable communications.',
    history: 'The first artificial satellite launched in 1957. Later missions introduced specialized systems for communication, navigation and remote sensing.',
    future: 'The Horizon Launch Tower is fictional. Future in-orbit servicing could extend useful spacecraft lifetimes where economics and compatible interfaces allow.',
    lab: 'Orbital mechanics station',
    sources: [{ title: 'NASA Earth Observatory · Catalog of Earth Satellite Orbits', url: 'https://science.nasa.gov/earth/earth-observatory/catalog-of-earth-satellite-orbits/' }],
    related: ['skyport', 'green', 'quantum'],
  },
]

export const districtById = Object.fromEntries(districts.map(district => [district.id, district])) as Record<DistrictId, District>

export function asset(path: string) {
  return `${import.meta.env.BASE_URL}assets/${path}`
}
