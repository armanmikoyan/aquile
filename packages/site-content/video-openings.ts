import type { SeedAsset, SiteMediaSeed } from "./types";

// Editorial remix directions and stills extracted from the published clips.
const shots = [
  {
    assetId: "07673f28-a1d1-5e94-ab08-dc164f6d6b81",
    title: "Storm Cavalry",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Fly alongside silver riders above the clouds as a giant made of lightning rises through the formation. Track at saddle height, letting wisps cross the lens before the lightning silhouettes each rider. Stagger the horses’ strides and let the armor catch a cold flash a beat before the thunder.",
    openingAssetId: "947b7028-d589-4995-8a18-27289e874146",
    storageKey: "site/videos/storm-cavalry/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000131",
    title: "Safari Diary",
    prompt:
      "Shoot a vertical handheld safari diary in the dry grasslands at sunset. Start with a bearded man in a field jacket holding the camera at arm’s length as two lion cubs climb onto his shoulders. Cut to a longer lens looking across the grass, then return to the man kneeling beside a full-grown lion. Keep the cubs curious and restless, occasionally blocking the lens. End after dark with the beam of a flashlight catching two bright eyes in the grass.",
    openingAssetId: "7f383c66-9f05-4b4e-9858-5c6f39e78bf5",
    storageKey: "site/videos/safari-selfie/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "3ba5438d-415c-5825-baad-b86a4e4ce26a",
    title: "Polar Ignition",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Start against the pistons of an ice crawler, then swing out across the snow as a blazing sphere lights the aurora. Let the mechanism shudder under load and throw granular snow out behind each tread. Ease the lens exposure down as the sphere rises so the purple sky remains visible above the glare.",
    openingAssetId: "6c3a79b6-6309-4c32-8bb4-cd43d49782c2",
    storageKey: "site/videos/polar-ignition/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000071",
    title: "Night Drive",
    prompt:
      "Film a vertical passenger-seat view of a driver in a white tank top in a red convertible. Hold the camera high and slightly behind his shoulder as he turns the wheel and looks back with a grin. Swing toward the windshield to catch white smoke rolling through a neon-lit street. Let pink and blue reflections slide over the red door and black dashboard as the car swings around. Finish facing forward down the boulevard with the palm trees silhouetted against the lights.",
    openingAssetId: "49a629f6-0fa0-4f6e-999e-717e8c791ba7",
    storageKey: "site/videos/night-drive/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "154d7466-78cd-5841-9cf4-241e5e684cd0",
    title: "Silk and Wings",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Slowly bring a model into focus behind a pale butterfly. Let it settle against her lips as the camera comes to rest. Focus on the fine veins of the pale wings. Make each wingbeat lift the insect only a few millimeters before it settles, with warm light passing through the translucent edges.",
    openingAssetId: "10abde2d-ac16-40a3-8d47-5265bb7dfa6c",
    storageKey: "site/videos/silk-and-wings/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "f94e6771-f0fe-58bb-8f0b-377446959abf",
    title: "Clockwork Carnival",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Dive between striped tents and hot air balloons in a floating carnival as a giant wind-up clown lumbers into view. Bank with the curve of the track as brass fittings streak past the lens. Let the balloons beyond drift almost imperceptibly, their striped fabric glowing where it faces the sun.",
    openingAssetId: "95996277-4b61-4ee0-a791-4e78f89e030a",
    storageKey: "site/videos/clockwork-carnival/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "89685aaf-a87f-54f2-8603-0ca926b01e30",
    title: "Brass Dragonfly",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Orbit a tiny mechanical dragonfly skimming over a sunlit pond. Catch the glint of brass gears as it darts past tall reeds. Skim just above the reeds, keeping the metal body sharp against streaks of reflected sunlight. Vibrate the wings in short bursts and send narrow rings across the water beneath it.",
    openingAssetId: "f3884485-68d8-4dc3-b620-7c2a4f9dc9db",
    storageKey: "site/videos/brass-dragonfly/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000111",
    title: "Crosswalk",
    prompt:
      "Begin on a quiet downtown crosswalk in warm late afternoon light. A woman with long dark hair and glasses crosses the stripes between tall brick buildings. Follow her with a handheld wide lens as she approaches and lifts her hands toward the camera. Use her fingers passing over the lens to hide a transition to a closer view of her face. Roll the camera as she leans toward it, then swing back to a full-body view with the street lines converging behind her.",
    openingAssetId: "04fb1c0a-75f3-40ea-87fe-b93b73bfb5db",
    storageKey: "site/videos/crosswalk/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "9162e8ea-29ba-548d-abc9-3411b690c5cb",
    title: "Paper Fox",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Turn a landscape into layered cut paper. Follow a fox through a red gate as autumn leaves sweep across the lens for each transition. Build depth with separate layers of fibrous red paper casting soft shadows on one another. Keep the fox’s outline legible even when a leaf wipes the lens and the landscape changes.",
    openingAssetId: "9f21f32a-8ef3-4391-8da7-0c19fdada83d",
    storageKey: "site/videos/paper-fox/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "6470509a-26db-5a6a-9abb-a48c5b1f8f94",
    title: "Prism Portrait",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Hold a portrait steady as the frame fractures like glass. Show a different transformation of the same person inside each shard. Anchor the eyes in exactly the same position across the reflections. Use sharp beveled edges and a slight delay between adjacent panes so each change reads before the next begins.",
    openingAssetId: "6c702a84-4ceb-40b8-a880-7ea6e069dfea",
    storageKey: "site/videos/prism-portrait/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000051",
    title: "Sunset Rider",
    prompt:
      "Track a motorcyclist dressed in black across an open stretch of pavement at sunset. Begin close to the rear tire as the front wheel lifts into a wheelie, then arc out to the side and let the low orange sun appear between the wheels. Bank with the rider as the motorcycle leans into a skid, leaving a pale ribbon of smoke over dark tire marks. Straighten the horizon as the bike accelerates away toward the last band of sunlight.",
    openingAssetId: "78f48d21-1b38-41b8-886d-02a980758556",
    storageKey: "site/videos/sunset-rider/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000091",
    title: "Sea Dog",
    prompt:
      "Film a vertical, wide-angle action selfie on the water just offshore. A smiling man in a dark green period coat, white curled wig, brown tricorn hat and narrow red sunglasses rides behind a dark brindle dog wearing lime-rimmed goggles with an orange mirrored lens. Keep the dog’s muzzle and flapping ears close to the camera as the man steadies it with one arm. Bounce over the chop and bank sharply, tilting the shoreline, palms and low buildings behind them. Let bright white wake streak past and sunlight flash across the goggles.",
    openingAssetId: "23d956a5-13bb-437e-b3c3-2cc5759c6746",
    storageKey: "site/videos/sea-dog/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "7e185f74-71c8-5406-a6eb-5ad1f36c0964",
    title: "Firefly Run",
    prompt:
      "Use the supplied opening frame to establish the composition and light. From the handlebars of a hoverbike, race through a fluorescent mushroom forest. Slow down as an iridescent insect glides just ahead of the visor. Let the handlebars dip under acceleration and rise over roots. Keep the glowing insect just ahead of focus, its light briefly tracing the edges of each mushroom cap.",
    openingAssetId: "a792d690-2402-4c4d-a88b-b22735880014",
    storageKey: "site/videos/firefly-run/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000081",
    title: "Beach Garage",
    prompt:
      "Open with a first-person view of a small dark car tumbling against a bright sky. Tilt down with it toward a sandy beach lined with palms. Show two hands reaching into the frame and a vertical strip of circular customization controls along the left edge. With each gesture, change the parked vehicle from a dark SUV to a green supercar, then a silver coupe. Cut close to the rims and orange brake calipers. Finish behind a white sports car as a burst of flame erupts from the exhaust.",
    openingAssetId: "320e370b-ec3b-49f1-b92d-bca150c3b90c",
    storageKey: "site/videos/sand-drift/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "275e2ba0-ffaa-529f-9435-460e3087d9e3",
    title: "Plasma Tide",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Skim a sea of golden plasma as bolts of blue lightning trace the rim of a black hole. Accelerate into the vortex. Follow the brightest filament through the dark, allowing smaller arcs to branch and die away. Let the molten glow rake across uneven surfaces without washing out the black between sparks.",
    openingAssetId: "ea9d66f0-3fd9-4e01-802f-f63774314973",
    storageKey: "site/videos/plasma-tide/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "8a704841-6a08-5d27-a8fa-311ce46538b2",
    title: "Sky Platform",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a technician sprinting across a floating structure as huge metal panels fold open underfoot against a pastel sky. Hold the runner near the lower third as each hinge turns under load. Reflect the pink sky in the moving panels and give the camera a short downward jolt at every landing.",
    openingAssetId: "321cae0f-0f1b-414a-a875-e50bc0f45b66",
    storageKey: "site/videos/sky-platform/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000151",
    title: "Castle Duel",
    prompt:
      "Stage a quick fight in a pale stone courtyard beneath weathered castle walls. A man in a black cap and dark street clothes faces an opponent with bright blue hair and a tan jacket. Stay close with a wide handheld lens as they parry, trade short punches and circle across the grass. Follow the blue-haired fighter back against the stone wall. Let the camera dip with the final kick and hold long enough to see the opponent slide down to the ground.",
    openingAssetId: "9628c1ef-f225-4c4f-8f07-6579d34de73e",
    storageKey: "site/videos/castle-duel/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "891290ee-bee5-5ad0-86d2-f54487ba375c",
    title: "Golden Barrier",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Show a glowing shield cracking above a stone fortress. Cut to the defenders holding it together as sparks rain down. Move from the shadow of the canyon toward the luminous wall. Let each impact travel outward in a ring, briefly lighting dust and the faces behind the shield before fading.",
    openingAssetId: "b57435f6-be23-443d-a981-5bd149e3edea",
    storageKey: "site/videos/golden-barrier/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "5b798a78-37ef-5ac4-b9e1-5e0604b749ae",
    title: "Iris Shift",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Fill the frame with one eye. Keep the camera close as the iris splits into smaller pupils and the reflections tremble. Begin with the eyelid shut. As it opens, rack focus from individual lashes to the iris, preserving the wet highlight on the cornea while the pattern changes underneath.",
    openingAssetId: "a6a62daf-391d-4a1f-920c-bf8d11ca8ce3",
    storageKey: "site/videos/iris-shift/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "46f2c3ae-b63e-549c-bf8a-176b68076e7c",
    title: "Aurora Rider",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Place a rider on a translucent flying creature. Track the silhouette through veils of jade light into the open sky. Keep the rider steady against the moving horizon. Soft green light should pass through the creature’s fins, revealing thin veins as it rolls into a bank above the mist.",
    openingAssetId: "599007e2-4154-4147-ae10-2cd0c5d6bf95",
    storageKey: "site/videos/aurora-rider/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000171",
    title: "Jet Set",
    prompt:
      "Open on a windswept airport apron under a flat grey sky. Follow a woman in a long cream coat toward the open stairs of a champagne-colored private jet. Her train drags behind her across the concrete as she pauses to greet the uniformed crew. Keep the plane’s doorway high in the vertical composition. As she starts up the steps, pan smoothly along the polished fuselage toward the wing and tail, catching the muted reflections of the runway in the metal.",
    openingAssetId: "0200e238-5b50-402e-8561-e533ea4afc4f",
    storageKey: "site/videos/jet-set/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "0cfe955b-8985-5ab3-8c49-2f3575a42797",
    title: "Canyon House",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Orbit a glass house on the edge of a desert canyon at golden hour. Pull back slowly to reveal the reflecting pool and the valley below. Use a slow architectural dolly, holding the vertical lines of the glass straight. Let the distant ridges barely move while the pool edge slides across the foreground and water spills over it.",
    openingAssetId: "c37435f0-aabd-4791-bbb1-a59aaf1df9b5",
    storageKey: "site/videos/canyon-house/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "675eeff2-865f-59bb-b034-fb65929c0755",
    title: "Tiny Kingdom",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Fly between flowers at insect height and follow miniature riders on dragonflies as they dart into a battle above the forest floor. Push through petals that briefly fill the whole frame. Keep the riders tiny against the stems, with rapid wingbeats disturbing pollen and casting flickering shadows on the leaves.",
    openingAssetId: "7db4def3-b36b-413b-afb7-40608acabe17",
    storageKey: "site/videos/tiny-kingdom/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "2b76b4af-d78c-59f3-a783-a47b63b83b1e",
    title: "Pink Pursuit",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Race low over bright green grass with a tiny blue-suited runner as a giant pink creature bounds after him. Shoot low across sunlit grass, keeping the runner just ahead of the pink creature. Its fur ripples with each heavy stride and the grass bends in the wake of its feet.",
    openingAssetId: "98ec1585-7c18-4325-8b1a-391b942088e9",
    storageKey: "site/videos/pink-pursuit/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000101",
    title: "Heli Drop",
    prompt:
      "Set the camera low in the snow on a high ridge with mountains stretching into cloud behind it. A woman in an oversized white fur coat and black face covering walks toward the lens while a dark helicopter hovers over the ridge. Cut between a wide silhouette and a close view of her brushing back her hair and lifting her sleeve. Send loose snow across the frame in the rotor wash. Let the coat briefly fill the lens before revealing her against the blue sky.",
    openingAssetId: "9c62b033-be16-486b-9742-e988ed338c2b",
    storageKey: "site/videos/heli-drop/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "d7635b36-2c75-5257-900e-a6e01704a75c",
    title: "Shield Burst",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a pilot diving between warships. Catch a cyan shield lighting up as it deflects an incoming blast. Keep the armored silhouette centered as energy gathers along the seams. Let the shock front push smoke out in a circle and send loose fragments tumbling toward the lens.",
    openingAssetId: "62487bcb-4494-4ca5-964a-7bda93e44aa4",
    storageKey: "site/videos/shield-burst/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000011",
    title: "Extra Time",
    prompt:
      "Film a night football match from pitch level with a long sideline lens. Keep a player in a plain white shirt, black shorts and white socks centered as he carries the ball across the bright green turf. Let opponents in pale kits close in from both sides. Track the small touches of his boots, then widen just enough to catch a sliding tackle and his change of direction. Keep the crowd soft and the stadium lights reflected on the moving ball.",
    openingAssetId: "658d618f-7e99-4d0b-9b38-5a34d08380ba",
    storageKey: "site/videos/extra-time/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "1d444255-9085-5b4e-8e35-ce0fcaca21f1",
    title: "Pyramids Awake",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Film a landmark from a helicopter. Let the pyramids unfold into giant machines as sand pours off their moving armor. Open close enough to see fissures in the stone, then climb into a wide orbit. Give the blocks enormous inertia and let curtains of sand keep falling after each plate locks in place.",
    openingAssetId: "716a0b55-c796-489c-9ab8-80ae89f4a8c6",
    storageKey: "site/videos/pyramids-awake/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "4b29f42b-562a-579f-8002-b6b5c4ca5c60",
    title: "Fleet Collision",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Weave through two fleets battling above a planet and follow a beam of white light toward a colossal mothership. Pass close beneath a hull so the scale becomes clear before revealing the opposing fleet. Keep the stars steady while hot debris spins away from the collision in slow arcs.",
    openingAssetId: "3854d4ba-6601-4a22-8c20-4b4c883a47f7",
    storageKey: "site/videos/fleet-collision/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "c67f7725-1e8b-577d-821a-4f71a602d421",
    title: "Studio Portrait",
    prompt:
      "Use the supplied opening frame to establish the composition and light. A model wearing long crystal earrings turns toward the lens. Hold a tight portrait as cool blue and soft pink light move across her face. Hold focus on the nearer eye, retaining pores and the tiny pearls along the eyelid. The earrings should swing past the turn and settle as the cool key light reaches her cheek.",
    openingAssetId: "fc294aac-82a5-4a64-9501-faa08394e5d1",
    storageKey: "site/videos/studio-portrait/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000061",
    title: "Cash Out",
    prompt:
      "Place a low, wide-angle camera on a bedroom table looking up at a man with cropped purple hair in a black sequined jacket, white shirt and pale gloves. He lifts thick bundles of banknotes toward the lens and shifts them from hand to hand. Let the stacks briefly obscure his face before he spreads the bills into a broad fan. Keep the room softly lit by a window and catch little points of light on the jacket whenever he turns his shoulders.",
    openingAssetId: "976a00b6-738b-40b5-b4ce-36439d21856b",
    storageKey: "site/videos/cash-out/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "5dddb354-ec38-5f62-9d08-b70e3d8b9128",
    title: "Crystal Descent",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a rider weaving through turquoise crystal pillars as the hull of a falling starship begins to break apart overhead. Ride alongside the motorcycle as its tires slide over loose grit. Let the forks compress on impact and scatter blue reflections across the visor as the tunnel opens up.",
    openingAssetId: "d069ff05-86ee-4667-b978-639f7d24d322",
    storageKey: "site/videos/crystal-descent/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "33bb30bf-4f2a-5075-9ea1-da05e3af0bca",
    title: "Sunlit Wings",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a blue butterfly between shafts of sunlight in a green forest. Slow to a close orbit as a parrot catches its wing. Drift through the patterned foliage until the butterfly comes into focus. Let the bird’s beak move with a quick precise snap against the slower motion of floating dust.",
    openingAssetId: "0b73d812-eb1b-406d-a017-4ae97a232cf5",
    storageKey: "site/videos/sunlit-wings/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000021",
    title: "Street Style",
    prompt:
      "Cut a vertical street-fashion sequence between two contrasting looks. Begin with a model in a long black coat, dark head covering and slim sunglasses outside a concrete building. Cut on a footstep to the older man in @Image 1, keeping his brown beret, vivid magenta scarf, rust trousers and long color-block coat. Track him from below as he strides between sunlit stone buildings and blue glass offices. Alternate close portraits with wide crosswalk shots, matching the models’ steps across cuts. Finish on the colorful coat swinging past the camera.",
    openingAssetId: "3d8e44ec-d015-491b-a8d0-f69d6dc24a23",
    storageKey: "site/videos/orange-room/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "32d5c862-26ef-5d69-9a75-8fa05431a7ef",
    title: "Forest Encounter",
    prompt:
      "Use the supplied opening frame to establish the composition and light. On a torchlit path in a misty forest, follow a warrior turning to face a winged creature as it swoops between the trees. Hold behind the figure at shoulder height and let the tree trunks reveal the creature gradually. Its breath pushes the fog forward and its weight shakes droplets from the branches.",
    openingAssetId: "31e82372-b809-4375-aa2f-dc35caa40727",
    storageKey: "site/videos/forest-encounter/opening-v1.jpg",
    width: 1440,
    height: 804,
  },
  {
    assetId: "8ef1d2cd-a8e2-5db1-95ff-f466121bceef",
    title: "Orbital Fracture",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Float alongside an astronaut as a planet fractures behind him. Push close to the visor and catch the change in his expression. Stay tight on the astronaut’s eyes as the reflection of fire crosses the visor. Let the helmet turn slightly later than the gaze and keep the stars visible through the glare.",
    openingAssetId: "f794cbee-b240-4da7-9808-3feb51b461c8",
    storageKey: "site/videos/orbital-fracture/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "68473b7e-0c9d-5ace-877d-9695b3693e39",
    title: "Above the Neon",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Two armored figures reach for each other beneath neon signs. Rise with them as they lift off and clear the skyline. Track the figures against the colored shop lights, separating them with a thin rim of cyan. Let street reflections slide across the polished surfaces as the camera circles.",
    openingAssetId: "69e5b331-ff5d-430f-9e72-270826de8542",
    storageKey: "site/videos/above-the-neon/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000121",
    title: "Cold Coke",
    prompt:
      "Shoot a vertical forced-perspective shot down a narrow cobbled street. Hold a chilled silver Diet Coke can close to the lens, beads of condensation visible on the metal. A woman in a white T-shirt and jeans approaches in the background and reaches forward. Time the handoff so the oversized can appears to shrink naturally into her grip. Keep the lettering facing camera as she lifts it to her lips, drinks, smiles and walks past the edge of the frame.",
    openingAssetId: "d13ae36e-381f-48d8-a6df-c530cfd753a0",
    storageKey: "site/videos/cold-coke/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "af078aec-1aef-5884-bc02-c62c7d27bc02",
    title: "Orbital Dogfight",
    prompt:
      "Rush along the ridged silver hull of a spacecraft as it threads a narrow gap between orbital structures. Keep the camera just above the metal surface so the panels rush past in the foreground. Bank with the craft when orange flashes flare between the towers. Slip past the bright blue exhaust of another ship, roll clear of the debris and reveal the curve of the planet beyond the damaged station.",
    openingAssetId: "c8e98bff-09de-4c8e-95cf-4e54920656c8",
    storageKey: "site/videos/cosmic-manta/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "eb404be3-0aa8-596b-88b6-ce744e5bf259",
    title: "Gravity Well",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Chase a brass steam hauler through floating rocks as a golden singularity bends the sky above the road. Move through the machinery with a slow, controlled roll. Let the instrument lights dim as the bright disk bends around the dark center and loose objects drift toward it.",
    openingAssetId: "9a079c4d-38c6-4f05-ace1-dddef1292b4e",
    storageKey: "site/videos/gravity-well/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "76d29dfe-bcf7-5ea2-8d8b-8bf8c6777303",
    title: "Reef Dive",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Dive through an alien reef in one smooth first-person take. Weave between glowing sea plants and follow the shafts of sunlight. Use a wide underwater lens with slight buoyant sway. Particles drift at several depths and bands of sunlight ripple over the coral as the camera slips between outcrops.",
    openingAssetId: "23f5fb93-a86b-4b74-9005-63fd74c89f7a",
    storageKey: "site/videos/reef-dive/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000141",
    title: "Night Cap",
    prompt:
      "Frame a man sitting high on the roof of a black boxy SUV on an empty road at night. Shoot from a neighboring car, looking slightly upward past the glossy door frame. He works the top of a bottle and a cloud of spray bursts into the warm streetlight. Follow the droplets as they scatter behind him. Ease back into a trailing shot as the SUV pulls ahead, its rear lights receding along a straight road lined with evenly spaced lamps.",
    openingAssetId: "5ad05040-2f1c-41c0-8991-42d3f2bfb395",
    storageKey: "site/videos/night-cap/opening-v1.jpg",
    width: 810,
    height: 1440,
  },
  {
    assetId: "c031832c-f808-5891-98ac-9e8858fec027",
    title: "Boss Level",
    prompt:
      "Stage a third-person fantasy game encounter inside a flooded cathedral. Hold the viewpoint behind a small cloaked swordsman as a towering enemy rises against a wall of stained glass. A heavy strike sends water spraying across the dark floor. Follow a low evasive roll as a burning blade cuts through the mist. Keep the combat indicators steady at the edge of the screen and the orange reflections moving with the ripples.",
    openingAssetId: "0e88bb1a-ff11-43df-9408-40c66895c438",
    storageKey: "site/videos/boss-level/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "0389fcab-274d-5f39-8b0a-d1134e50208e",
    title: "Jade Flight",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow an iridescent feathered serpent at full speed over golden pyramids and through dense green jungle. Begin on the gold pupil and pull back along overlapping teal feathers. Let each turn travel down the body in a wave while the canopy races past far below.",
    openingAssetId: "c450db10-8a6f-4333-bc6c-1f7b4bca84fb",
    storageKey: "site/videos/jade-flight/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "885faf8c-9982-5006-87aa-ad71eb1f6a77",
    title: "Night Express",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Run along the roof of a speeding train as tunnels open onto a succession of impossible landscapes. Keep the roof seams rushing toward the lens and add a small bounce to every stride. Use the black of each tunnel to change the scenery while preserving speed and direction.",
    openingAssetId: "414d4485-f447-4c88-be9a-277f7d4dffa3",
    storageKey: "site/videos/night-express/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "db9022fa-2393-5858-84ac-d1b4a3012942",
    title: "Lunar Landing",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Start on the Earth reflected in an astronaut’s visor. Cut to a boot kicking up moon dust in slow motion, then a gloved hand brushing the surface. Begin with the landscape reflected in the curved visor. Let the boot lift a fan of dry dust that follows clean arcs in low gravity, with hard sunlight and no atmospheric haze.",
    openingAssetId: "525489f1-0ded-47fe-85c1-0400c7eac7f2",
    storageKey: "site/videos/lunar-landing/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "01c5ab06-d7b7-5e39-a8d4-53b26483d07b",
    title: "Glacier Giant",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Begin on a frozen landscape and let a mountain-sized figure rise from the ice. Follow the avalanche as the glacier breaks apart. Hold a wide horizon as the first cracks open. Show small slabs breaking loose before the mass rises, then let a rolling cloud of powdered ice obscure its lower body.",
    openingAssetId: "05695aaa-5f98-4e21-b6ce-dcd2f9f0472a",
    storageKey: "site/videos/glacier-giant/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "fd05dfe8-319c-5c6e-8093-feb1a9afd28e",
    title: "Dragon Unbound",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow trails of light across an ice field until they converge into two glowing eyes. Pull out as a dragon breaks free. Track along the ice at ground level. Light should travel through existing fractures before the surface buckles and heavy pieces slide off the creature’s emerging shoulders.",
    openingAssetId: "a508c382-3afe-4ee2-804d-037181fd8fc7",
    storageKey: "site/videos/dragon-unbound/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "fb56d761-ccca-5dd7-8aec-b62258e1eea9",
    title: "Desert Light",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Extreme close-up of a desert traveler at sunset. Track from his beard to his eye as the low sun catches individual strands of hair. Hold a tight profile against the sun. Pick out individual beard hairs in the rim light and let a quiet breath move the lips as airborne dust drifts through the shallow focus.",
    openingAssetId: "5fc32b7c-c5e1-46a8-90cd-cd6b0ce1e04d",
    storageKey: "site/videos/desert-light/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "ab57d432-772e-5532-bd18-26c252e149b1",
    title: "Canopy Rivals",
    prompt:
      "Frame two small monkeys facing one another on a sunlit branch. One has pale fur around its face and the other has a dark crown. Let the pale monkey bare its teeth and lean forward while the other shifts its weight onto its front paws. Catch a sudden swipe and a scramble for balance, then settle into a tight profile of both animals still chattering against the soft green canopy.",
    openingAssetId: "8efe79e8-48c1-413b-8c76-25df60e1aa0b",
    storageKey: "site/videos/canopy-rivals/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "42ba3b72-6b58-5604-9c41-cff6c7ce16bc",
    title: "Thunder Pass",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Chase a dragon rider through a snowstorm between granite spires. Let lightning reveal a much larger creature in the fog. Move toward the peaks under low cloud, keeping the nearest rock face dark. Let a flash reveal the ridgeline in layers and briefly turn the rain into silver streaks.",
    openingAssetId: "d64d35e2-43ec-4572-8a96-8af0ebda737d",
    storageKey: "site/videos/thunder-pass/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "0007bc8b-f0d7-52b7-9755-0c10b5821ca3",
    title: "Neon Pursuit",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Cut from a driver’s eyes in the rearview mirror to a low tracking shot along the wheel as neon signs streak across wet asphalt at night. Start in the rearview mirror with the driver’s eyes sharp. Cut on acceleration to the spinning wheel, carrying the streak of pink reflected signage across both angles.",
    openingAssetId: "e9b4ca81-14cc-41c8-b516-8a667d49d194",
    storageKey: "site/videos/neon-pursuit/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "062094cc-57b4-537f-aabb-49aa41e8c007",
    title: "Sporefall",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Track a battered truck through a forest of giant violet mushrooms as a fiery object drops through the canopy. Stay close behind the vehicle as it bounces over wet roots. Spores swirl in the disturbed air and dots of blue light slide over the mud on the doors.",
    openingAssetId: "6e6476f2-81ae-4e76-9e14-ce9231ef4180",
    storageKey: "site/videos/sporefall/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "98364f41-936d-52f4-a43f-fddc35b1a529",
    title: "Nebula Rush",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Start close on a face flying through a glowing nebula. Orbit halfway around the subject and race toward the planet ahead. Begin close on the expression, keeping the eyes in focus during the orbit. Let the colored vapor stream past the cheeks before the planet occupies the center of the frame.",
    openingAssetId: "e7bc5477-bfde-45db-b57b-54e4968988c7",
    storageKey: "site/videos/nebula-rush/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "4d6eccfa-513a-5eef-a459-8e9cece2426e",
    title: "Breach",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Start underwater, inches from the eye of a sea leviathan. Break through the surface with it as enormous tentacles rise from the waves. Hold on the textured curve in darkness until it begins to move. Give the surrounding material a moment to stretch before it breaks and scatters across the foreground.",
    openingAssetId: "96f084c7-10b6-42c7-bf8d-c9e6ae640d62",
    storageKey: "site/videos/breach/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "75787715-f8ff-5a7e-91a0-b6d7a9bcfd63",
    title: "Abyssal Light",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Trail a heavy drilling rover across a dark ocean floor. Its lamps sweep across a giant glowing eye in the deep. Keep the structure small in silhouette against the enormous blue light. Let the water pick up its color in broken streaks, with spray blowing sideways across the lower frame.",
    openingAssetId: "48080377-64cc-4534-a686-d68b92990943",
    storageKey: "site/videos/abyssal-light/opening-v1.jpg",
    width: 1440,
    height: 618,
  },
  {
    assetId: "35ee98c7-3914-5852-9eea-4d406b54d7d9",
    title: "Lost Map",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Stage a playful animated exchange at a jungle temple. A glowing treasure map goes missing and a little tree creature gives a guilty wave. Hold a beat on the creature’s widening eyes before the guilty gesture. Let the other characters turn one at a time and keep the glow of the map reflected in their pupils.",
    openingAssetId: "79f38f5a-512f-4315-9cf5-87dd2506c029",
    storageKey: "site/videos/lost-map/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "e65ce5ce-f7ea-522d-b8cf-5904f972a288",
    title: "Kitchen Fire",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a chef slicing a red pepper, then cut to a low angle as the pan tilts and a sheet of flame rolls up through the kitchen. Begin with a knife rocking through red pepper on a scarred board. Cut on the downward stroke to the pan, following the vegetables upward as a flare lights the chef’s sleeves.",
    openingAssetId: "292ebd97-2c44-4013-a6f6-e0273fdf9d32",
    storageKey: "site/videos/kitchen-fire/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000031",
    title: "Mounted Archer",
    prompt:
      "Fly low over a sunlit green hillside toward a line of timber posts. A rider on a dark horse gallops across the slope, throwing a narrow plume of dust behind the hooves. Bank past the posts and fall in behind the horse as it clears a low obstacle. Move alongside the rider and tighten the shot as she raises a curved bow, draws the string back to her cheek and takes aim. Keep the horizon steady while her hair and the reins move with the gallop.",
    openingAssetId: "736efb02-4214-45e2-88cb-869185a9286e",
    storageKey: "site/videos/horse-rider/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000161",
    title: "Bridge Clash",
    prompt:
      "Stage a close martial arts exchange on a rain-slick stone bridge beneath tall arches and floating towers. A dark-haired fighter in navy channels violet sparks around his hands. His opponent wears a sand-colored hooded robe edged in gold light. Follow a punch from the shoulder to the point of impact, whip around a blocked kick and cut close to the dark-haired fighter’s eyes. Pull wide as the two opponents rush together again, with purple and gold reflections stretching across the wet paving.",
    openingAssetId: "4a83b8b1-f358-41e8-a538-9ede59aea9b6",
    storageKey: "site/videos/bridge-clash/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "f5731f96-d912-5351-83bd-a76d9a92f8b4",
    title: "Gold Circuit",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Begin on gold circuitry lighting up under skin. Pull back to reveal a cyborg sprinting through a laboratory wall in a shower of sparks. Trace the warm pulse beneath the surface before accelerating with the runner. Let the shoulder break through first, then follow the heavier pieces of wall falling behind the sparks.",
    openingAssetId: "7cf9b14e-a75b-4de4-a59c-8b9eb328c9ff",
    storageKey: "site/videos/gold-circuit/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "10000000-0000-4000-8000-000000000041",
    title: "Cold Drop",
    prompt:
      "Start behind a helmeted figure at the open door of an aircraft high above a patchwork of snowy fields, roads and industrial buildings. Tip the camera out through the opening and let the horizon roll as the figure drops away. Follow the descent from above, picking up the thin lines of roads and dark trees below. A bright explosion blooms beside a building, followed by a second plume of black smoke. Carry the camera past the rising smoke toward the frozen ground.",
    openingAssetId: "532896a9-d739-44ee-bf1e-116384bd55fc",
    storageKey: "site/videos/cold-drop/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "eb2d392c-d28e-5107-9a40-349e54f8c866",
    title: "Petal Blade",
    prompt:
      "Track across a grey battlefield at ground level as a woman in a flowing white dress steps between the advancing soldiers. Center her as she raises a sword with both hands and drives its point into the earth. Cut close to the blade as delicate pink buds open on its surface. Rise into an overhead view as a circular wave of flowering branches spreads through the grass toward the watching fighters.",
    openingAssetId: "3c91ac85-96b5-498c-bf06-c7ed37417ec1",
    storageKey: "site/videos/petal-blade/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "2f9ecaf4-11d5-5baf-aa3d-f929cc6bafd8",
    title: "Arctic Simulation",
    prompt:
      "Use the supplied opening frame to establish the composition and light. A polar bear approaches an explorer on the ice. Cut back to a living room as a woman lifts her VR headset. Keep the figures small on the blue ice until the bear closes the distance. Track backward as its paws throw snow and the traveler turns, breath visible in the cold.",
    openingAssetId: "54c8bfa3-887f-4c97-b1c6-23bc1d661c53",
    storageKey: "site/videos/arctic-simulation/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "6c62d186-ca98-5b3c-981a-0094122f8d03",
    title: "Garden Watch",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Peer through a gap in a clipped hedge at a man in a red striped shirt working in a garden. Let the soft foreground leaves drift across the lens as he straightens, pauses and looks up into the sun. Pull focus from the nearest glossy leaf to his eyes and hold the reaction.",
    openingAssetId: "8fda4b21-df79-4d39-9935-f7f21ac6f34c",
    storageKey: "site/videos/frontier-motion-06/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "0ef5d97b-619d-5610-b7d9-4f19f85623ca",
    title: "Rain Crossing",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a lone pedestrian carrying a black umbrella across a rain-soaked city street. Track sideways at waist height as each step displaces a thin sheet of water. Let orange signs and cool storefronts stretch into broken reflections, keeping the face in soft shadow beneath the umbrella.",
    openingAssetId: "af981c1e-f6eb-457d-b743-24df5a173239",
    storageKey: "site/videos/frontier-motion-07/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "17c9228b-ad7e-55c9-860d-913b16533447",
    title: "Wet Clay",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Frame the potter’s hands close against a softly lit workshop. Follow the rim of the spinning clay as wet fingers compress it and slowly draw the walls upward. Keep the rotation perfectly centered while slip collects between the knuckles and sunlight catches the fine rings on the surface.",
    openingAssetId: "91ac6d64-5610-4c72-893e-eceb6c7c46cd",
    storageKey: "site/videos/frontier-motion-11/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "66979d28-23b9-55a8-9aa7-dd30c6d9f13a",
    title: "Morning Rehearsal",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Hold a full-length view of a dancer in a bright rehearsal room. Begin with both arms raised, then let the weight shift through the feet into a controlled turn. Follow with a subtle lateral move, keeping the contact of the shoes and the reflection in the polished floor visible.",
    openingAssetId: "53c9755e-cde4-4630-804e-e93ac64fafb2",
    storageKey: "site/videos/frontier-motion-15/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "497ded91-e3e7-5cbd-8a5a-d5b78bc95438",
    title: "Wildflower Orbit",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Look straight down on two astronauts lying among dense yellow and purple wildflowers. Float the camera slowly upward with a gentle clockwise turn. Let the stems bend around the weight of the suits and show the sky moving across the curved visors as a breeze passes through the meadow.",
    openingAssetId: "63e3f7cb-e9d6-494f-bd7a-4620df74cd26",
    storageKey: "site/videos/frontier-motion-16/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "247792e3-5904-5ebd-bb22-186c8c336b84",
    title: "Fire Run",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Ride in the front seat of a roller coaster speeding toward a rocky tunnel. Keep the rails firmly connected to the landscape as they plunge and bank. Let orange flames light the tunnel walls in passing bursts, with the camera vibrating at the rail joints and settling as the track straightens.",
    openingAssetId: "d1d1a7fe-7f0e-43f2-b53e-7ebfbb0a3d0f",
    storageKey: "site/videos/frontier-motion-17/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "e0d1507b-8bed-5951-8090-b2d78a50a00c",
    title: "Riverfall",
    prompt:
      "Open on a wide aerial view of the East River at dusk. Frame the suspension bridge against a golden horizon with the dark waterfront below. A vast dark mass rises on the near side of the bridge, lifting the river into a vertical curtain. Keep the camera drifting sideways as sheets of water pour from the underside and a flock scatters above it. Hold the skyline steady to show the scale of the object.",
    openingAssetId: "a71c7649-bfe3-44a6-a036-3edb7c08284d",
    storageKey: "site/videos/frontier-motion-18/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "1fb504bf-e3fa-50bf-b195-35ec7ec03761",
    title: "Burning Ice",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Fly just above the surface of a frozen channel following a streak of orange fire between snow-covered banks. Use a smooth forward rush, keeping the horizon level as the glowing trail bends. Let steam rise from the point of contact and catch warm reflections in the blue ice before they fade.",
    openingAssetId: "1e8d3b0c-542d-4f42-a0de-60c2a9d11447",
    storageKey: "site/videos/frontier-motion-19/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "175e6b59-f4f9-5a64-8e4b-7beb2d7e37f5",
    title: "Village Arrival",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Frame a bearded man in an embroidered blue coat walking through a rustic village. Retreat at his pace on a slightly uneven path, holding focus on his expression. Let the heavy fabric swing with each step and the figures behind him move in and out of shafts of afternoon light.",
    openingAssetId: "240c9726-38e7-4b02-aaf7-f4b3f0822f0d",
    storageKey: "site/videos/frontier-motion-20/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "fcd867b2-d3d4-5b8a-a84f-5aa5e45fb375",
    title: "Glass Squid",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a translucent pink squid through the dark water in a close underwater tracking shot. Let the fins ripple in sequence and the tentacles curl behind each pulse of the mantle. Side light should reveal the delicate internal structure while tiny suspended particles drift past at different speeds.",
    openingAssetId: "cd7e113f-597e-4d83-9432-590d93b80ad0",
    storageKey: "site/videos/frontier-motion-23/opening-v1.jpg",
    width: 1440,
    height: 816,
  },
  {
    assetId: "06ef9474-95ca-55ed-9f66-75c68977ddd5",
    title: "Orbital Touch",
    prompt:
      "Look out through the dark metal rim of a spacecraft hatch toward Earth floating against black space. Let a white-suited astronaut drift into view and extend a glove toward the lens. As the fingers spread, form a second hand out of bright amber particles in the foreground. Bring the two palms together, illuminating the folds of the suit in warm light before the glowing hand breaks apart into drifting sparks.",
    openingAssetId: "1dfdb965-f9e7-44f7-bd09-2ea823165201",
    storageKey: "site/videos/frontier-motion-24/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "1d705910-006e-52d3-a9aa-ce21380404dc",
    title: "Ring of Fire",
    prompt:
      "Glide above a dense city at night, following the gaps between damaged buildings toward a column of smoke. Drop to street level through drifting embers and find a solitary figure in dark armor walking through the wreckage. Keep the face centered as a ring of orange fire opens just behind the figure. Push into a tight portrait, then ease back as the light catches the edges of the armor.",
    openingAssetId: "55d242fb-b4eb-4fbe-a5a2-abff00a892f2",
    storageKey: "site/videos/frontier-motion-25/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "196118f0-55c9-57f5-97f4-0c53918250f6",
    title: "Firefly Garden",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Begin low among dark green leaves with a handful of tiny lights hanging in the air. Ease focus from a nearby stem to the fireflies moving beyond it. Let each insect blink at a different interval, tracing small irregular paths against the soft colors of the garden at dusk.",
    openingAssetId: "e38aa1c1-724b-4534-ace9-b0e31fc47729",
    storageKey: "site/videos/frontier-motion-27/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "159a2a18-8a73-57a6-b658-73c6b7373c7d",
    title: "Forest Rally",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Track a dark off-road vehicle as it cuts along a narrow woodland trail. Keep the lens close to the ground and pan with the front wheel as the suspension compresses. Let loose dirt spray backward and streaks of sunlight move across the body between the trees.",
    openingAssetId: "313cbce8-15cd-4599-8a4b-9bf2855e2b2e",
    storageKey: "site/videos/frontier-motion-28/opening-v1.jpg",
    width: 1440,
    height: 810,
  },
  {
    assetId: "682ca443-2400-589d-85da-3865b6bef11f",
    title: "Tunnel Sprint",
    prompt:
      "Use the supplied opening frame to establish the composition and light. Follow a cyclist from behind as the bike accelerates through an underpass toward a sunlit street. Keep the lens close to the rear wheel with a subtle side-to-side sway in time with the pedals. Let the exposure adapt gradually as the rider leaves the shade and the shadow stretches over the road.",
    openingAssetId: "155dc976-96f0-46d0-af46-f4fb5c9867b2",
    storageKey: "site/videos/frontier-motion-29/opening-v1.jpg",
    width: 1440,
    height: 816,
  },
];

const byVideo = new Map(shots.map((shot) => [shot.assetId, shot]));

export function withOpening(item: SiteMediaSeed): SiteMediaSeed {
  const shot = byVideo.get(item.assetId);
  if (!shot) return item;
  const { title, prompt, openingAssetId } = shot;
  return { ...item, title, prompt, openingAssetId };
}

export const openingAssets: SeedAsset[] = shots.map(({ openingAssetId, storageKey, width, height }) => ({
  id: openingAssetId,
  kind: "image",
  localPath: storageKey.slice("site/".length),
  storageKey,
  contentType: "image/jpeg",
  width,
  height,
  durationMs: null,
  aspectRatio: width < height ? "9:16" : width > height * 2 ? "21:9" : "16:9",
}));
