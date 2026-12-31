create function pg_temp.correct_video(node jsonb, shots jsonb) returns jsonb
language plpgsql as $$
begin
  if jsonb_typeof(node) = 'array' then
    return coalesce((select jsonb_agg(pg_temp.correct_video(value, shots) order by n)
      from jsonb_array_elements(node) with ordinality as elements(value,n)), node);
  elsif jsonb_typeof(node) = 'object' then
    if node->>'kind' = 'video' and shots ? (node->>'assetId') then
      return node || (shots -> (node->>'assetId'));
    end if;
    return coalesce((select jsonb_object_agg(key,pg_temp.correct_video(value,shots)) from jsonb_each(node)),node);
  end if;
  return node;
end;
$$;

update public.site_entries
set data = pg_temp.correct_video(data, $clips${
  "10000000-0000-4000-8000-000000000131": {
    "assetId": "10000000-0000-4000-8000-000000000131",
    "title": "Safari Diary",
    "prompt": "Shoot a vertical handheld safari diary in the dry grasslands at sunset. Start with a bearded man in a field jacket holding the camera at arm\u2019s length as two lion cubs climb onto his shoulders. Cut to a longer lens looking across the grass, then return to the man kneeling beside a full-grown lion. Keep the cubs curious and restless, occasionally blocking the lens. End after dark with the beam of a flashlight catching two bright eyes in the grass.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000071": {
    "assetId": "10000000-0000-4000-8000-000000000071",
    "title": "Night Drive",
    "prompt": "Film a vertical passenger-seat view of a driver in a white tank top in a red convertible. Hold the camera high and slightly behind his shoulder as he turns the wheel and looks back with a grin. Swing toward the windshield to catch white smoke rolling through a neon-lit street. Let pink and blue reflections slide over the red door and black dashboard as the car swings around. Finish facing forward down the boulevard with the palm trees silhouetted against the lights.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000111": {
    "assetId": "10000000-0000-4000-8000-000000000111",
    "title": "Crosswalk",
    "prompt": "Begin on a quiet downtown crosswalk in warm late afternoon light. A woman with long dark hair and glasses crosses the stripes between tall brick buildings. Follow her with a handheld wide lens as she approaches and lifts her hands toward the camera. Use her fingers passing over the lens to hide a transition to a closer view of her face. Roll the camera as she leans toward it, then swing back to a full-body view with the street lines converging behind her.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000051": {
    "assetId": "10000000-0000-4000-8000-000000000051",
    "title": "Sunset Rider",
    "prompt": "Track a motorcyclist dressed in black across an open stretch of pavement at sunset. Begin close to the rear tire as the front wheel lifts into a wheelie, then arc out to the side and let the low orange sun appear between the wheels. Bank with the rider as the motorcycle leans into a skid, leaving a pale ribbon of smoke over dark tire marks. Straighten the horizon as the bike accelerates away toward the last band of sunlight.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000091": {
    "assetId": "10000000-0000-4000-8000-000000000091",
    "title": "Sea Dog",
    "prompt": "Film a vertical, wide-angle action selfie on the water just offshore. A smiling man in a dark green period coat, white curled wig, brown tricorn hat and narrow red sunglasses rides behind a dark brindle dog wearing lime-rimmed goggles with an orange mirrored lens. Keep the dog\u2019s muzzle and flapping ears close to the camera as the man steadies it with one arm. Bounce over the chop and bank sharply, tilting the shoreline, palms and low buildings behind them. Let bright white wake streak past and sunlight flash across the goggles.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000081": {
    "assetId": "10000000-0000-4000-8000-000000000081",
    "title": "Beach Garage",
    "prompt": "Open with a first-person view of a small dark car tumbling against a bright sky. Tilt down with it toward a sandy beach lined with palms. Show two hands reaching into the frame and a vertical strip of circular customization controls along the left edge. With each gesture, change the parked vehicle from a dark SUV to a green supercar, then a silver coupe. Cut close to the rims and orange brake calipers. Finish behind a white sports car as a burst of flame erupts from the exhaust.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000151": {
    "assetId": "10000000-0000-4000-8000-000000000151",
    "title": "Castle Duel",
    "prompt": "Stage a quick fight in a pale stone courtyard beneath weathered castle walls. A man in a black cap and dark street clothes faces an opponent with bright blue hair and a tan jacket. Stay close with a wide handheld lens as they parry, trade short punches and circle across the grass. Follow the blue-haired fighter back against the stone wall. Let the camera dip with the final kick and hold long enough to see the opponent slide down to the ground.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000171": {
    "assetId": "10000000-0000-4000-8000-000000000171",
    "title": "Jet Set",
    "prompt": "Open on a windswept airport apron under a flat grey sky. Follow a woman in a long cream coat toward the open stairs of a champagne-colored private jet. Her train drags behind her across the concrete as she pauses to greet the uniformed crew. Keep the plane\u2019s doorway high in the vertical composition. As she starts up the steps, pan smoothly along the polished fuselage toward the wing and tail, catching the muted reflections of the runway in the metal.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000101": {
    "assetId": "10000000-0000-4000-8000-000000000101",
    "title": "Heli Drop",
    "prompt": "Set the camera low in the snow on a high ridge with mountains stretching into cloud behind it. A woman in an oversized white fur coat and black face covering walks toward the lens while a dark helicopter hovers over the ridge. Cut between a wide silhouette and a close view of her brushing back her hair and lifting her sleeve. Send loose snow across the frame in the rotor wash. Let the coat briefly fill the lens before revealing her against the blue sky.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000011": {
    "assetId": "10000000-0000-4000-8000-000000000011",
    "title": "Extra Time",
    "prompt": "Film a night football match from pitch level with a long sideline lens. Keep a player in a plain white shirt, black shorts and white socks centered as he carries the ball across the bright green turf. Let opponents in pale kits close in from both sides. Track the small touches of his boots, then widen just enough to catch a sliding tackle and his change of direction. Keep the crowd soft and the stadium lights reflected on the moving ball.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000061": {
    "assetId": "10000000-0000-4000-8000-000000000061",
    "title": "Cash Out",
    "prompt": "Place a low, wide-angle camera on a bedroom table looking up at a man with cropped purple hair in a black sequined jacket, white shirt and pale gloves. He lifts thick bundles of banknotes toward the lens and shifts them from hand to hand. Let the stacks briefly obscure his face before he spreads the bills into a broad fan. Keep the room softly lit by a window and catch little points of light on the jacket whenever he turns his shoulders.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000021": {
    "assetId": "10000000-0000-4000-8000-000000000021",
    "title": "Street Style",
    "prompt": "Cut a vertical street-fashion sequence between two contrasting looks. Begin with a model in a long black coat, dark head covering and slim sunglasses outside a concrete building. Cut on a footstep to the older man in @Image 1, keeping his brown beret, vivid magenta scarf, rust trousers and long color-block coat. Track him from below as he strides between sunlit stone buildings and blue glass offices. Alternate close portraits with wide crosswalk shots, matching the models\u2019 steps across cuts. Finish on the colorful coat swinging past the camera.",
    "model": "",
    "duration": "0:13"
  },
  "10000000-0000-4000-8000-000000000121": {
    "assetId": "10000000-0000-4000-8000-000000000121",
    "title": "Cold Coke",
    "prompt": "Shoot a vertical forced-perspective shot down a narrow cobbled street. Hold a chilled silver Diet Coke can close to the lens, beads of condensation visible on the metal. A woman in a white T-shirt and jeans approaches in the background and reaches forward. Time the handoff so the oversized can appears to shrink naturally into her grip. Keep the lettering facing camera as she lifts it to her lips, drinks, smiles and walks past the edge of the frame.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000141": {
    "assetId": "10000000-0000-4000-8000-000000000141",
    "title": "Night Cap",
    "prompt": "Frame a man sitting high on the roof of a black boxy SUV on an empty road at night. Shoot from a neighboring car, looking slightly upward past the glossy door frame. He works the top of a bottle and a cloud of spray bursts into the warm streetlight. Follow the droplets as they scatter behind him. Ease back into a trailing shot as the SUV pulls ahead, its rear lights receding along a straight road lined with evenly spaced lamps.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000031": {
    "assetId": "10000000-0000-4000-8000-000000000031",
    "title": "Mounted Archer",
    "prompt": "Fly low over a sunlit green hillside toward a line of timber posts. A rider on a dark horse gallops across the slope, throwing a narrow plume of dust behind the hooves. Bank past the posts and fall in behind the horse as it clears a low obstacle. Move alongside the rider and tighten the shot as she raises a curved bow, draws the string back to her cheek and takes aim. Keep the horizon steady while her hair and the reins move with the gallop.",
    "model": "",
    "duration": "0:10"
  },
  "10000000-0000-4000-8000-000000000161": {
    "assetId": "10000000-0000-4000-8000-000000000161",
    "title": "Bridge Clash",
    "prompt": "Stage a close martial arts exchange on a rain-slick stone bridge beneath tall arches and floating towers. A dark-haired fighter in navy channels violet sparks around his hands. His opponent wears a sand-colored hooded robe edged in gold light. Follow a punch from the shoulder to the point of impact, whip around a blocked kick and cut close to the dark-haired fighter\u2019s eyes. Pull wide as the two opponents rush together again, with purple and gold reflections stretching across the wet paving.",
    "model": ""
  },
  "10000000-0000-4000-8000-000000000041": {
    "assetId": "10000000-0000-4000-8000-000000000041",
    "title": "Cold Drop",
    "prompt": "Start behind a helmeted figure at the open door of an aircraft high above a patchwork of snowy fields, roads and industrial buildings. Tip the camera out through the opening and let the horizon roll as the figure drops away. Follow the descent from above, picking up the thin lines of roads and dark trees below. A bright explosion blooms beside a building, followed by a second plume of black smoke. Carry the camera past the rising smoke toward the frozen ground.",
    "model": ""
  },
  "af078aec-1aef-5884-bc02-c62c7d27bc02": {
    "assetId": "af078aec-1aef-5884-bc02-c62c7d27bc02",
    "title": "Orbital Dogfight",
    "prompt": "Rush along the ridged silver hull of a spacecraft as it threads a narrow gap between orbital structures. Keep the camera just above the metal surface so the panels rush past in the foreground. Bank with the craft when orange flashes flare between the towers. Slip past the bright blue exhaust of another ship, roll clear of the debris and reveal the curve of the planet beyond the damaged station."
  },
  "c031832c-f808-5891-98ac-9e8858fec027": {
    "assetId": "c031832c-f808-5891-98ac-9e8858fec027",
    "title": "Boss Level",
    "prompt": "Stage a third-person fantasy game encounter inside a flooded cathedral. Hold the viewpoint behind a small cloaked swordsman as a towering enemy rises against a wall of stained glass. A heavy strike sends water spraying across the dark floor. Follow a low evasive roll as a burning blade cuts through the mist. Keep the combat indicators steady at the edge of the screen and the orange reflections moving with the ripples."
  },
  "ab57d432-772e-5532-bd18-26c252e149b1": {
    "assetId": "ab57d432-772e-5532-bd18-26c252e149b1",
    "title": "Canopy Rivals",
    "prompt": "Frame two small monkeys facing one another on a sunlit branch. One has pale fur around its face and the other has a dark crown. Let the pale monkey bare its teeth and lean forward while the other shifts its weight onto its front paws. Catch a sudden swipe and a scramble for balance, then settle into a tight profile of both animals still chattering against the soft green canopy."
  },
  "eb2d392c-d28e-5107-9a40-349e54f8c866": {
    "assetId": "eb2d392c-d28e-5107-9a40-349e54f8c866",
    "title": "Petal Blade",
    "prompt": "Track across a grey battlefield at ground level as a woman in a flowing white dress steps between the advancing soldiers. Center her as she raises a sword with both hands and drives its point into the earth. Cut close to the blade as delicate pink buds open on its surface. Rise into an overhead view as a circular wave of flowering branches spreads through the grass toward the watching fighters."
  },
  "e0d1507b-8bed-5951-8090-b2d78a50a00c": {
    "assetId": "e0d1507b-8bed-5951-8090-b2d78a50a00c",
    "title": "Riverfall",
    "prompt": "Open on a wide aerial view of the East River at dusk. Frame the suspension bridge against a golden horizon with the dark waterfront below. A vast dark mass rises on the near side of the bridge, lifting the river into a vertical curtain. Keep the camera drifting sideways as sheets of water pour from the underside and a flock scatters above it. Hold the skyline steady to show the scale of the object."
  },
  "06ef9474-95ca-55ed-9f66-75c68977ddd5": {
    "assetId": "06ef9474-95ca-55ed-9f66-75c68977ddd5",
    "title": "Orbital Touch",
    "prompt": "Look out through the dark metal rim of a spacecraft hatch toward Earth floating against black space. Let a white-suited astronaut drift into view and extend a glove toward the lens. As the fingers spread, form a second hand out of bright amber particles in the foreground. Bring the two palms together, illuminating the folds of the suit in warm light before the glowing hand breaks apart into drifting sparks."
  },
  "1d705910-006e-52d3-a9aa-ce21380404dc": {
    "assetId": "1d705910-006e-52d3-a9aa-ce21380404dc",
    "title": "Ring of Fire",
    "prompt": "Glide above a dense city at night, following the gaps between damaged buildings toward a column of smoke. Drop to street level through drifting embers and find a solitary figure in dark armor walking through the wreckage. Keep the face centered as a ring of orange fire opens just behind the figure. Push into a tight portrait, then ease back as the light catches the edges of the armor."
  }
}$clips$::jsonb), updated_at=now()
where key in ('explore','home','studio','login','nav');

update public.media_assets set duration_ms=13125 where storage_key in ('site/videos/orange-room/preview.mp4','site/videos/orange-room/preview-wall.mp4');
update public.media_assets set duration_ms=10042 where storage_key in ('site/videos/horse-rider/preview.mp4','site/videos/horse-rider/preview-wall.mp4');
