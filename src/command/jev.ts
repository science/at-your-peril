/**
 * Jev, the typed decision model (docs/references/jev.md), as the classifier of the layered
 * parse: it answers only closed questions about a clause the lexicon could not place. Which
 * order is it? Is it a question, a negated order, or not about sailing? Does it hold several orders? Which mark, which sail plan? Code
 * then reads the open values (courses, points, miles). All questions go in one request.
 */
import type { ParseContext } from "./context.ts";
import { replyRequest, type ReplyLabel } from "./replies.ts";

/** The orders Jev chooses between, with descriptions and example phrasings. */
export const VERB_OPTIONS = {
  steer_course: "Steer a compass course or heading, given in degrees or compass points, perhaps for a stated distance: 'steer 330', 'course nor'west', 'come to south-south-east', 'steer east for 5 cables'.",
  alter_course: "Turn a stated amount to starboard (right) or larboard (port, left) of the present heading: 'two points to starboard', 'alter course ten degrees to port', 'two points to the left'.",
  luff: "Turn a little closer to the wind, pointing higher, without passing through it: 'luff', 'bring her up a point', 'a point closer to the wind'.",
  bear_away: "Turn a little further away from the wind, without passing through it: 'bear away', 'keep her away two points', 'bear off'.",
  steady: "Hold the present heading exactly as she is now, without turning; or go on as she is for a distance or a time: 'steady', 'steady as she goes', 'keep her so', 'proceed a mile', 'carry on as we are for ten minutes'.",
  full_and_by: "Sail close-hauled, as near the wind as she will lie, perhaps on a named tack: 'full and by', 'haul your wind', 'close-hauled on the larboard tack'.",
  tack: "Tack: turn the bow (her head) through the wind, the wind crossing the bow, onto the other tack: 'tack', 'come about', 'ready about', 'go about', 'turn her through the wind'.",
  wear: "Wear ship: turn away from the wind until it is right astern, then on round onto the other tack, the stern passing through the wind; turning round before the wind: 'wear', 'wear ship', 'wear her round'.",
  heave_to: "Heave to: stop the ship where she lies, by backing a topsail against the wind: 'heave to', 'lie to', 'bring her to', 'stop the ship'. Not turning her head up into the wind to lose her way, which is to round her up.",
  make_sail: "Change the sail she carries to a whole sail plan, named or as a step more or less: 'make sail topsails', 'plain sail', 'reef topsails', 'bare poles', 'shorten sail', 'take in some of the sail', 'put up all the sails', 'go faster'.",
  handle_sail: "Work particular sails named singly or by kind, leaving the rest as they are, rather than a whole sail plan: clew up, haul up or brail up (into their gear, not furled), furl or hand, set or sheet home, let fly the sheets, or reef one sail: 'clew up the topgallants', 'haul up the courses', 'up courses', 'furl the royals', 'set the courses', 'let fall the courses', 'let fly the topgallant sheets', 'reef the fore topsail'.",
  carry_sail: "A standing order to carry as much sail as she safely can, the officers choosing the sail and changing it as the wind changes, rather than a named sail plan: 'make all sail she can carry', 'carry all she will bear', 'crack on'.",
  beat_to: "Work to windward to a place a stated distance away on a compass bearing: 'beat to north-east five miles'.",
  sail_course: "Sail the rest of the marked trial course, rounding all the remaining marks in order: 'sail the course', 'finish the course'.",
  round_mark: "Round a named buoy or mark, perhaps leaving it to a named side: 'round No. 1 to larboard', 'leave the wing mark to starboard'.",
  make_for: "Sail to a named buoy, mark or boat: 'make for No. 1', 'head for the mark boat', 'stand towards the weather mark'.",
  bring_to: "Sail to a named buoy, mark or boat and stop there, hove to close by it: 'bring to by the mark boat', 'heave to near No. 2'.",
  keep_station: "Keep the ship placed against another vessel under way, by her speed: match her speed or keep pace with her; keep station on her, astern, abeam, on her quarter or bow; close on her or chase her, perhaps at a rate and until a distance off; or open the distance and draw off from her; or follow her; or keep so many knots over or under her speed, to gain on her or let her gain: 'match speed with the hoy', 'keep station two cables astern of her', 'close on the hoy at a knot until a cable off', 'chase the hoy', 'separate from her until three cables off', 'follow the hoy', 'give us a knot on the hoy', 'half a knot slower than her', 'keep the hoy on our beam'. Closing her and running parallel to her at a distance is a station on her beam: 'close with her to two cables running parallel to her', 'run alongside her at two cables'.",
  match_course: "Steer the same course as another vessel, parallel to her, whatever she steers and as she alters it, perhaps keeping her speed as well; no compass course is given: 'match course with the hoy', 'steer the same course as her', 'sail parallel to the hoy', 'match her course and speed'.",
  keep_speed: "Hold a stated speed of our own through the water, a number of knots, the officers making and shortening sail to keep it; no other vessel is named and no sail plan: 'make four knots', 'keep her at five knots', 'slow to three knots'.",
  lay_aboard: "Bring the ship right alongside another vessel, side against side, so that she can be grappled, perhaps on a named side of her: 'lay her aboard', 'lay alongside the hoy', 'range up alongside her', 'come alongside the hoy on her weather side'. An order to the helm, not to the boarders.",
  under_way: "Get the ship moving again when she is stalled: in irons, taken aback, going astern or lying stopped; the master takes the helm and the sails until she has way on her and answers her helm, perhaps on a named tack: 'get her under way', 'get us out of irons', 'fill away', 'get some way on her', 'pay her off'. Not the trimming of particular sails.",
  intercept: "Steer to meet a moving vessel where she will be, cutting her off, rather than chasing where she is now: 'intercept the hoy', 'cut her off', 'head her off before she makes the land', 'shape a course to meet her'.",
  take_weather_gauge: "Work up to windward of a vessel and keep station there, directly to windward of her, so that we have the wind of her and choose when to close, perhaps at a distance named: 'take the weather gauge of the hoy', 'get to windward of her', 'gain the wind of the hoy', 'win the weather gage of her, three cables off'.",
  rake: "Cross close under a vessel's stern, or across her bows, so that our broadside fires down the length of her decks: one order, though said with 'and': 'cross her stern and rake her', 'rake the hoy', 'pass under her stern', 'get across her stern and rake'.",
  haul_off_refit: "Draw off out of the enemy's gunshot, heave to and put the damaged sails and rigging to rights, then say she is refitted: 'haul off and refit', 'stand off out of range and repair', 'take her out of gunshot and knot and splice'.",
  belay: "Cancel or take back the order just given: 'belay that', 'cancel that order', 'as you were'.",
  // The orders on deck (every-order-understood.md, O4): carried out alongside the helm and sail orders.
  beat_to_quarters: "Beat to quarters: send every man to his station for action and clear the ship for action, with the drum, or quietly, without the drum, the word passed: 'beat to quarters', 'clear for action', 'drum the men to quarters', 'beat to quarters, quietly', 'pass the word for quarters, no drum'.",
  beat_retreat: "Stand the ship's company down from quarters: 'beat the retreat', 'secure from quarters', 'stand the men down'.",
  cast_loose_guns: "Cast loose the great guns: take off the lashings that hold them for sea, ready to load and run out: 'cast loose your guns', 'unlash the guns'.",
  run_out_guns: "Run out the great guns: open the gunports and haul the guns out until the muzzles stand outside the side, perhaps one side only: 'run out the guns', 'run out the starboard battery', 'haul the guns out'.",
  secure_guns: "Run the great guns in, shut the ports and lash them for sea: 'secure your guns', 'house the guns', 'lash the guns down'.",
  load_guns: "Load the great guns, perhaps with a named shot (round, double, grape, canister, chain, bar, said as one word or two) or with fresh powder, perhaps one side only: 'load with grape', 'load chainshot', 'double shot your guns', 'reload with fresh powder', 'draw the charges and reload'.",
  fire_as_they_bear: "Open fire with the great guns where the ship lies, each gun firing as soon as it bears on the target, perhaps naming the target; or one gun fired as a warning shot across a vessel's bows: 'fire as they bear', 'open fire', 'fire at will', 'fire on the cask as they bear', 'let them have it as the guns come to bear', 'fire a warning shot at her', 'a shot across her bows'. With no target, or on any enemy, each gun fires on whatever enemy bears ('fire as they bear on any enemy', 'free fire'); and perhaps only within effective range ('hold your fire till she is within effective range', 'hold your fire until we are close').",
  engage: "Engage or attack a vessel: the master closes her on her quarter to gun range if she is beyond it, then keeps her on our beam while the great guns fire as they bear: 'engage the hoy', 'attack her', 'engage the enemy', 'bring her to action', 'go in and fight her', 'keep attacking', 'we'll deal with her first'.",
  fire_chasers: "Fire only the chase guns, at the bow or the stern, as they bear, the broadside holding its fire, perhaps at a vessel named: 'fire the bow chasers', 'open fire with the chase guns', 'fire the stern chasers at the hoy', 'fire the bow guns'.",
  fire_broadside: "Fire a broadside: every ready gun of one side fired together, once: 'fire a broadside', 'give her the starboard broadside', 'fire the larboard battery', 'let her have a full broadside', 'stand by to fire a broadside', 'on my word'; or, with 'by broadsides' or 'hold fire for a broadside', the standing order to fire each side's broadside whenever it is ready.",
  aim_guns: "Aim the great guns at a part of the target: her hull, or her rigging, masts and sails: 'aim at her rigging', 'aim low', 'fire high', 'go for her spars'; or her decks, where her people are: 'sweep her decks', 'fire into her waist'.",
  cease_fire: "Stop firing the great guns: 'cease firing', 'hold your fire', 'no more firing'.",
  grapple: "Throw the grapnels to hold a vessel alongside: 'grapple her', 'grapnels away', 'get the grappling irons across'.",
  cast_off_grapnels: "Let go the grapnels and lines holding a vessel alongside: 'cast off', 'let go the grapnels', 'let her go'.",
  boarders_away: "Send the boarders across onto the vessel alongside: 'boarders away', 'away boarders', 'over you go, boarders'.",
  muster_boarders: "Have the boarders made ready and mustered, not yet sent across: 'prepare boarders', 'stand by to board', 'have the boarders stand by'.",
  hoist_out_boat: "Hoist a ship's boat out over the side into the water: 'hoist out the cutter', 'lower the launch', 'man the cutter', 'put the cutter in the water', 'hoist out the cutter and tow her astern', 'take all the boats in tow', 'put all the boats in the water'.",
  clear_away_boat: "Have a boat made ready to hoist out, gripes off and tackles rigged, her crew mustered at the side and armed and her officer named, without putting her in the water yet: 'clear away the cutter', 'ready the cutter', 'get the cutter ready to go in the water', 'prepare to hoist out the jolly boat'.",
  secure_boat: "Stand a boat cleared away down again, griped in her place: 'secure the cutter', 'stand down the cutter'.",
  hoist_in_boat: "Hoist a ship's boat in from the water and stow her aboard: 'hoist in the cutter', 'recover the cutter', 'get the cutter aboard'. Not a boat hauled up alongside and left in the water.",
  send_boat_away: "Send a boat in the water away under her own officer, to sail ahead or on her errand: 'away the cutter', 'send the cutter on ahead'.",
  recall_boat: "Call a boat that is away back to the ship: 'recall the cutter', 'call the cutter back', 'signal the cutter to return', 'haul the cutter alongside', 'get everybody back'; perhaps quietly, or with a gun fired: 'recall her without a gun', 'fire a gun to recall the cutter'.",
  take_possession: "Send a boat to take possession of a vessel that has struck, or of each that has, putting a prize crew aboard her: 'send the cutter to take possession of the hoy', 'take possession of her', 'send a prize crew to her', 'away the cutter to the hoy and take her'.",
  answer_signal: "Answer a signal a boat or vessel has made to us, with the answering pendant: 'answer her signal', 'acknowledge it'.",
  ask_repeat: "Ask a boat or vessel to repeat a signal not understood: 'ask her to repeat it', 'make the interrogative', 'we didn't read her signal'.",
  ask_con: "Ask the sailing master who has the helm and who has the sails at this moment, the captain or the master: who is conning our own ship: 'who has the helm?', 'who has the con?', 'is the helm mine or yours?', 'who is steering her?'.",
  ask_intentions: "Ask the sailing master what he himself means to do next with our own ship, his plan or intentions: 'what are your intentions?', 'what do you intend?', 'what will you do next, master?'.",
  ask_advice: "Ask the sailing master what he would advise or recommend doing now, his counsel on how she lies: 'what would you advise?', 'what would serve?', 'what do you recommend, master?'; or a captain's civil request for it: 'I'd welcome your advice on our situation'.",
  ask_signal: "Ask the signal midshipman to say again the last signal a boat or vessel made to us, what her flags said: 'what was her signal?', 'what's the signal?', 'what did the cutter signal?'; or what answer we have to give to a signal or a challenge: 'what can we answer?', 'how do we reply to them?'. Not asking her to make it again.",
  make_of: "Ask the officers what they make of another vessel: what she is, how she bears, how far off, her course and speed, how badly she is hurt, or what flag she shows; or have her asked to show her flag: 'what do you make of the hoy?', 'what ship is that?', 'how far is the hoy?', 'range and bearing of the hoy', 'how is the hoy getting on?', 'where away is she?', 'what flag is she flying?', 'ask her to show her colours'.",
  ask_guns: "Ask the first lieutenant what our own guns hold: which are loaded, on which side, and how much powder is left: 'which guns are loaded?', 'is there anything left to fire on the larboard side?', 'how much powder have we left?', and what shot and aim they have: 'what are we aiming at?'.",
  ask_losses: "Ask how many of our own men are killed and wounded, not the enemy's: 'what's our loss?', 'how many men down?', 'what is the butcher's bill?', 'the surgeon's report'.",
  sound_well: "Have the well sounded: ask how much water is in our hold, or whether she is making water: 'sound the well', 'how much water has she?', 'is she making water?'.",
  ask_damage: "Ask for a report of our own ship's damage and the repairs in hand: 'what's our damage?', 'damage report', 'how badly are we hit?', 'what's the state of her?', 'are we much cut up?', 'how go the repairs?'.",
  ask_sight: "Ask what vessels are in sight, and where: 'what vessels are in sight?', 'where are the merchants?', 'what can you see?'.",
  ask_prizes: "Ask how many prizes we have taken, and which: 'how many prizes have we?', 'what have we taken?'.",
  ask_position: "Ask the master for our position by his reckoning, the latitude and longitude by account: 'what's our position?', 'where are we?', 'where do you make us?'.",
  ask_work: "Ask the first lieutenant what work is in hand: every party at work, its men and how long until it is done, or about one job: 'what work is in hand?', 'what are the hands doing?', 'is a crew fishing the mainmast?', 'how long until the mainmast is fished?'.",
  ask_boats: "Ask where our own boats are and which are aboard: 'where are our boats?', 'what boat is on board'.",
  hail_for_boat: "Hail a vessel, to speak to her: 'hail her', 'speak that ship'; or hail one that has struck to send her own boat across to us, with her captain or master and his papers: 'hail the hoy to send her boat', 'order her to send her captain across', 'have her send a boat'.",
  repel_boarders: "Muster the people at the side with pikes and cutlasses to meet an enemy who means to board us: 'prepare to repel boarders', 'stand by to receive boarders', 'pikes and cutlasses'.",
  man_guns: "Send more men to the great guns: the marines, or men from the sails, to help man the guns that are short-handed ('send the marines to man the guns', 'put the sail trimmers on the guns'); every gun crew to the guns of one side, or both sides again ('put every gun crew on the larboard battery', 'man both sides'); or the men at work about the ship sent back to the guns ('send men back to the guns', 'get the repair gangs back on the guns').",
  ask_which: "Ask which vessel the officer just spoke of: 'which ship?', 'which one do you mean?'.",
  ask_sail: "Ask what sail our own ship is under: 'what sail is set?', 'what canvas are we carrying?'.",
  darken_ship: "Put out every light the ship shows, and screen the binnacle, so she cannot be seen by her lights at night: 'darken ship', 'douse the lights', 'lights out'.",
  show_lights: "Light the ship's lanterns again after she was darkened: 'show lights', 'light the lanterns'.",
  show_light: "Show lights over the side toward a light seen ashore, as the answer to its signal: 'answer with one light', 'show a light toward the shore'.",
  keep_lead: "Keep a leadsman in the chains heaving the lead and calling the depth as she goes: 'keep the lead going', 'a man in the chains'.",
  lead_both: "A leadsman in each chains, sounding twice as often: 'a man in each chains'.",
  cast_lead: "One cast of the lead: 'get a cast of the lead', 'heave the lead'.",
  stop_lead: "Take the leadsman out of the chains: 'lay in the leadsman', 'stop the lead'.",
  deep_sea_lead: "Heave her to and get a cast of the deep-sea lead, where the hand line finds no bottom: 'get a cast of the deep-sea lead'.",
  ask_depth: "Ask what depth of water she is in: 'what water have we?', 'how deep is it?'.",
  bend_cables: "Bend the cables to the anchors and cock-bill them, ready to let go: 'bend the cables', 'get the anchors ready'.",
  come_to_anchor: "Bring the ship to an anchor where she is, or where the lead gives the depth said; with a spring if said; or moor her with her head turned out, or to a point of the compass; or anchor outside the sands, leaving the work to the boats: 'come to an anchor', 'anchor in ten fathoms', 'moor her with her head to seaward', 'anchor outside the sands and send the boats in'.",
  let_go_anchor: "Let go an anchor, the one named: 'let go the best bower', 'let go'.",
  veer_cable: "Veer out more cable on the anchor named: to so many fathoms, to the long service, or more: 'veer to sixty fathoms', 'pay out the small bower to sixty fathoms', 'give her more cable'.",
  heave_in_cable: "Heave the cable in, on the anchor named: to so many fathoms or a short stay: 'heave in to a short stay', 'heave in on the kedge'.",
  weigh_anchor: "Weigh the anchor and get it up: 'weigh anchor', 'up anchor'.",
  slip_cable: "Let the cable go now, with a buoy on its end, leaving the anchor: 'slip the cable', 'let the cable go'.",
  cut_cable: "Cut the cable, losing the anchor: 'cut the cable'.",
  spring: "Put a spring on the cable, heave on it, or bring a broadside to bear on a vessel or mark with it: 'put a spring on the cable', 'heave on the spring to bring the guns to bear on the battery'.",
  lay_out_anchor: "Carry out the kedge, the stream or a bower by boat, ahead or astern, to windward or toward a point of the compass, to warp or heave her off: 'lay out the kedge astern', 'carry out the stream anchor to the westward'.",
  recover_anchor: "Pick up a slipped anchor by its buoy: 'recover the anchor', 'pick up the best bower'.",
  ask_anchor: "Ask how the ship rides at anchor, whether the anchor has bitten and holds her, and how much cable is out: 'how is she riding?', 'is she holding?', 'has the anchor bitten?'.",
  land_party: "Send a boat to put people ashore on a beach: 'land the passengers at the cove', 'put the party ashore'. Putting people down into a boat that is not to go yet is to embark them.",
  take_off_party: "Send a boat to bring people off a beach: 'take off the shore party', 'bring the party off', 'send the boat for the soldiers'; or to wait on the beach for people who are not down there yet, or to go in with only her own crew: 'send the cutter ashore without the passengers'.",
  storm_battery: "Land a party to take a battery ashore from the land side: 'storm the battery', 'send the boats to spike the guns', 'land the party to destroy the battery', 'land the party at the cove to take the battery', 'storm the battery with sixty royalists'.",
  withdraw_party: "Recall the party ashore to the boats: 'recall the party', 'call the party back'.",
  ask_tide: "Ask the master when high or low water is, whether the tide is making or ebbing, and which way and how fast the tide or current is setting the ship: 'when is high water?', 'how is the tide setting?', 'is there a current?'; or when a bar will have water or be shut, and what we do if we are there too early.",
  ask_bearing: "Ask the master where a place lies, a bearing and a distance: 'where is the cove?', 'how does the land bear?'.",
  ask_aground: "Ask the master whether she is aground: 'are we aground?', 'is she afloat?'.",
  ask_float: "Ask when the tide will float her off: 'when will she float?'.",
  ask_moon: "Ask the moon's age and phase and when she rises or sets: 'what is the moon?', 'when is moonrise?'.",
  ask_bottom: "Ask what the bottom is under her: 'what is the bottom here?', 'what's on the arming?'.",
  ask_draught: "Ask how much water the ship draws: 'what does she draw?', 'what's our draught?'.",
  take_departure: "Give the master a fix to reckon from: a place's bearing and distance, two places' bearings, or a latitude and longitude: 'take a departure, the cove bears south two miles', 'our position is 48 41.5 N 2 28.3 W'.",
  yaw_to_fire: "Turn the ship for a minute so that the guns of her broadside point at a vessel, fire as they bear, and come back to the course; or do so each time the broadside is ready: 'yaw', 'turn so that our guns can hit her', 'turn until the guns bear', 'yaw to bring the guns to bear on the brig', 'yaw to fire as the broadside is ready'.",
  ask_our_speed: "Ask our own ship's speed by the log: 'what's our speed?', 'how fast are we going?'.",
  ask_gun_range: "Ask how far our guns reach, perhaps of one kind, the carronades, the long guns or the chasers: 'what is the range of our guns?', 'how far do the carronades reach?'.",
  ask_guns_bear: "Ask whether our guns bear on a vessel, and if not how to bring them to bear: 'will the guns bear on her?', 'can we bring our broadside to bear on the brig?'.",
  ask_guns_ready: "Ask when the guns will be loaded and ready to fire, perhaps of one side: 'when will the guns be ready?', 'how long till the larboard guns are loaded?', 'when can we fire?'.",
  sweeps: "Row the ship herself with the sweeps, her long oars, in a calm, or stop; or have them made ready, or use them to move her a distance, turn her or stop her: 'out sweeps', 'man half the sweeps', 'lay in the sweeps', 'relieve the men at the sweeps', 'get the sweeps ready', 'sweep her ahead a hundred yards', 'turn her round with the sweeps'.",
  ask_people: "Ask the first lieutenant how the ship's company are, their mood and their belief in the captain, not what work they are at: 'how are the people?', 'what's the mood on the lower deck?', 'what do the men think of me?'.",
  rally_people: "Steady the people's nerve in action: lay the hatches with a guard so none run below, give them a cheer, declare the colours will not be struck, or send an officer to steady the men at a group of guns: 'lay the hatches', 'give them a cheer', 'nail the colours to the mast', 'send Mr Lisle to the after guns'.",
  use_discretion: "Leave the fight to the first lieutenant's judgement while the captain is below: 'fight her as you see fit', 'use your discretion'.",
  make_for_port: "End the day's work, or the whole mission, and go home or into port, leaving whatever is not done: 'make for port', 'head to port', 'return to harbour', 'let's go home', 'end the mission', 'that will do for today', 'gather the prizes and make sail for home'.",
  glass_aloft: "Send an officer to the masthead with a telescope to look at a distant ship, or call him down: 'take a glass to the masthead', 'Mr Lisle, take a glass aloft', 'come down from the masthead'.",
  disguise_ship: "Make her look a harmless French merchantman: 'have the people wave and cheer', 'send the people below', 'hail her in French', 'look like a slack ship', 'up the people', 'belay the disguise'.",
  // Taught at the re-record of 2026-12-25 (T218 and the queue before it).
  stand_out: "Take the ship off the land and out to sea, away from the coast, the course left to the master; or home, the work done: 'stand out to sea', 'make an offing', 'get us clear of the land', 'take us home'.",
  stand_in: "Take the ship in nearer the land, the course left to the master, sounding as she goes: 'stand in', 'take us closer to the shore', 'edge in toward the beach', 'nearer the land'.",
  wait_for: "Lie to and wait where she is until something happens or an hour comes: the friends' light shown ashore, darkness, daylight, the boat's return, the tide, water on a bar, the moon, both boats, the surf going down, or the ship's own way coming off her: 'wait for the light', 'wait till she has lost her way', 'wait for the tide to turn', 'wait until the moon is down', 'wait until dark', 'wait here until the boat is back', 'wait till eight o'clock'.",
  leave_for_tonight: "Give up the landing for tonight and come back another night: 'come back tomorrow', 'not tonight', 'we'll try again tomorrow night'.",
  wet_sails: "Wet the sails, buckets of water hoisted to the tops, so that the guns' flash and burning wads are less likely to set a sail alight: 'wet the sails', 'get water on the sails', 'wet the canvas again'.",
  run_in_guns: "Run the great guns in from their ports, loaded and cast loose still, the crews at them, not lashed for sea: 'run the guns in', 'haul the guns in from the ports'.",
  lay_back: "Drop or press the ship back on her anchor cable, with the wind or a sail laid aback, until the anchor takes hold of the ground: 'lay her back on her cable', 'get the anchor to dig in', 'use the sail to put a strain on the cable'.",
  make_cable_fast: "Let out no more anchor cable, and hold it at what is out: 'make the cable fast', 'that's enough cable'.",
  ask_snubbing: "Ask why the ship jerks or pulls up short at her anchor, or how to ease it: 'how do I stop her jerking?', 'she's snubbing'.",
  ask_pilot: "Ask the pilot, Jean Renouf, the Jerseyman, what he says: where he thinks the ship is, how the tide sets here, what ground to look out for: 'what does the pilot say?', 'what does Renouf think?', 'where does the pilot put us?'.",
  buoy_cable: "Pass a rope and a buoy to the cable's end now, so that it can be slipped at once later; she still rides to it: 'buoy the cable', 'have the cable buoyed'.",
  ask_surf: "Ask how the surf or the sea is on the beach, and whether a boat could land there: 'how is the surf?', 'could the boat get ashore?', 'is it safe to land?'.",
  ask_task: "Ask what our orders or our task are, and what is still to be done: 'what are our orders?', 'what do we do now?', 'what's next?', 'how should we begin?', 'what do you propose?', 'are we finished here?'.",
  ask_light: "Ask about the light our friends are to show from the shore: when and where it is due, what it looks like, whether it has shown, whether they have seen our answer: 'when will they show the light?', 'any sign of the lantern?', 'what are we looking for?'.",
  ask_party: "Ask about the passengers or soldiers to be landed or taken off, not our own crew: who they are, where they are, how many there are, how many are hurt and how many are still to come, whether they are ashore, who takes them in and how long the boat will be: 'where are the passengers?', 'are they ashore yet?', 'how many of the wounded are still to come?', 'who commands the boat?'.",
  ask_hidden: "Ask whether the ship can be seen from the shore, when it will be dark, or what becomes of us if we are still here by day: 'can they see us?', 'are we hidden?', 'is it dark enough?', 'what if it gets light and we are still here?'.",
  ask_arrival: "Ask how long until our own ship reaches the place she is making for: 'how long until we get there?', 'when will we be off the cove?', 'are we nearly there?'.",
  ask_how_close: "Ask how near the land, or a battery to be attacked, the ship can safely go, or whether she is near enough to send the boat: 'how close can we get?', 'are we close enough?', 'are we too far out?'.",
  ask_hour: "Ask what time it is, or whether there is daylight enough left for what is to be done: 'what time is it?', 'what o'clock is it?', 'have we light enough to go in?'.",
  ask_weather: "Ask how the wind and the weather are: 'what's the weather like?', 'where is the wind?', 'is it going to blow?'.",
  ask_first: "Ask the master which of the enemies in sight to fight first: 'which should we go for first?', 'the lugger or the brig first?'.",
  ask_quarters: "Ask whether our people are at quarters and the ship cleared for action: 'are we at quarters?', 'is the ship cleared for action?'.",
  ask_struck: "Ask whether a vessel has struck her colours and is ours: 'has she struck?', 'has the brig surrendered?', 'is she ours?'.",
  shiver_sails: "Shiver a topsail or the topsails: brace the yards so the wind spills from them and they lift, to check her way: 'shiver the main topsail', 'let the main topsail lift'.",
  fill_sails: "Fill sails that were shivered, spilled or aback, so they draw again: 'fill the sails', 'fill the main topsail', 'let her sails draw again'.",
  back_sails: "Back a topsail, several topsails, or lay all aback: brace the yards round so the wind presses on the fore side of the sails, to check her way or stop her quickly; she is not hove to: 'back the main topsail', 'lay the main topsail to the mast', 'back the main and mizzen topsails', 'lay all aback', 'throw everything aback'.",
  spill_sails: "Spill the wind from every sail at once, letting go the sheets and bracing the yards round: 'spill the sails', 'spill everything', 'let go the sheets and spill the wind'.",
  hoist_colours: "Hoist or haul down the national colours: French colours as a ruse ('hoist French colours', 'show them the tricolour', 'hoist false colours'); our own, British, English, navy or the King's colours, the red, white or blue ensign ('hoist our colours', 'show our true colours', 'run up the ensign'); the French hauled down ('haul down the French colours'), or no colours shown ('show no colours').",
  gain_time: "Gain time against a challenge or private signal we cannot answer, by a ruse: wrong flags run up slowly, the signal halyards fouled, flags hoisted and lowered in confusion: 'gain time', 'play for time', 'foul the halyards', 'run up a wrong signal slowly', 'make a muddle of the flags'.",
  man_pumps: "Send men to work the pumps, so many or from a station named: the guns (perhaps a side's), the sail trimmers, the idlers (the cook, the cooper, the servants) or the hands to spare; or secure the pumps and send the men back: 'man the pumps', 'pump ship', 'put ten men on the pumps', 'send the waisters to the pumps', 'four men from the starboard guns to the pumps', 'send the idlers to the pumps', 'secure the pumps'.",
  signal_prizes: "Make a flag signal to one of our prizes, or to all of them: heave to, close, follow, steer a course for so many miles, make for a port, keep a distance from a vessel, take a vessel in tow, or annul the last signal: 'signal the hoy to heave to', 'signal the prizes to make for Plymouth', 'tell the prize to keep two miles from the enemy', 'send her into Plymouth', 'signal the prizes to take the hoy in tow'.",
  bend_sail: "Replace a split or torn sail with a new one from the sail room, one named or every split sail; or bend the storm canvas in place of the staysails and spanker, or the ordinary canvas again: 'bend a new fore topsail', 'shift the jib', 'send up a new main topsail', 'bend new sails', 'bend the storm canvas', 'bend the ordinary canvas again'.",
  get_spares_up: "Have the spare topsails got up from the sail room into the tops, ready to bend, before an action: 'get the spare topsails up', 'rouse the spare topsails up into the tops'.",
  strike_spares_down: "Have the spare topsails struck down from the tops into the sail room, after an action: 'strike the spare topsails below', 'send the spares down'.",
  shift_chasers: "Shift guns to the bow or stern ports to fire ahead or astern as chase guns, or back to the broadside: 'shift guns to the bow ports', 'man the stern chasers', 'return the chasers to their broadside ports'.",
  tow: "Take a vessel in tow with our own ship, with a hawser, or cast off the tow; a prize told to take one in tow is a signal to the prizes: 'take the hoy in tow', 'pass her a tow', 'pass a hawser to the hoy', 'cast off the tow', 'slip the tow'.",
  signal_gun: "Fire a gun with no shot as a sign: to leeward in friendship, to windward as a challenge: 'fire a gun to leeward', 'a lee gun', 'fire a weather gun'. Not a warning shot across a vessel's bows.",
  repair: "Repair our own damage: plug the shot holes, fother a leak, knot and splice the rigging, mend the sails, fish a mast, perhaps with so many men or men from the guns or the idlers: 'plug the shot holes', 'fother the leak with men from the guns', 'fother the leak with the idlers', 'repair the sails with four men', 'give the sailmaker four hands', 'fother the leak', 'knot and splice the rigging', 'fish the mainmast', 'repair the damage'.",
  wreck: "Get the wreck of a fallen mast aboard, saving its spars and sails, or cut it away: 'save the wreck', 'get the spars aboard', 'cut away the wreck', 'cut the wreck adrift'.",
  // Taught at the re-record of 2026-12-28.
  round_up: "Put the helm down and bring the ship's head right up into the wind, so that she loses her way: 'round her up into the wind', 'round to', 'bring her head to wind', 'shoot her up into the wind'. Not a course to be sailed close to the wind.",
  turn_away: "Turn the ship away from an enemy's fire that is raking her, or about to: 'turn away from the fire', 'turn us away', 'get our stern out of her fire'.",
  ask_sweeps: "Ask how the sweeps, the ship's long oars, stand or what they can do: 'what are the sweeps doing?', 'are the sweeps out?', 'what can we do with the sweeps?'.",
  boats_meet_outside: "Have the boats that are at the beach come out to the ship outside the channel, the ship having gone out without them: 'have the boats meet us outside', 'they can follow us out', 'signal the cutter to meet us in open water'.",
  lighten_ship: "Lighten the ship so that she floats higher, by starting her fresh water over the side or heaving guns overboard: 'lighten her', 'start the water', 'heave four guns overboard'.",
  mark_waypoint: "Mark a place on the chart for the captain, or name one he has marked: 'mark a waypoint here', 'call waypoint B the gap'.",
  ask_beat: "Ask how to work the ship up to a named place that lies to windward, on which tacks: 'how do we beat up to the entry?', 'can we lay the cape on this tack?'.",
  lay_off_entry: "Mark on the chart, or have the master work out, the place where the channel begins, its line or its pool; or ask how that is done: 'lay off the entry for me', 'mark the entry on the chart', 'how do I find the entry?'.",
  send_guide_boat: "Send the jolly boat down the channel with a light, to lie there as a mark or to lead the ship: 'send the jolly boat to the bar with a lantern', 'have the jolly boat lead us out'.",
  take_bearing: "Take the compass bearing of a mark on the land: 'take a bearing of the spire', 'what does the tree bear?'.",
  measure_angle: "Measure with the sextant the angle between two marks on the land: 'what is the angle between the spire and the tree?'.",
  wait_for_angle: "Tell the captain when a mark on the land comes to a bearing, when the angle between two marks comes to a figure, or when the two leading marks come into line: 'tell me when the marks are in one', 'tell me when the spire and the tree are 84 degrees apart', 'tell me when the spire bears southeast'.",
  ask_marks: "Ask whether the two leading marks are in line, one behind the other: 'how do the marks stand?', 'are the marks in one?', 'are we on the line?'.",
  edge_toward: "Bring her head a few degrees nearer the east or the west, as called by somebody watching the marks: 'more to the west', 'a little east'. Not a course to be steered.",
  // Taught at the re-record after the boats' work of 2026-12-29 and 30.
  embark: "Put people down into one of our boats lying alongside, to sit in her, without sending her away yet: the passengers, the party for the shore, or only her own crew; or bring them up out of her into the ship again: 'put the passengers in the cutter', 'load the cutter', 'man the cutter with her crew only', 'take the passengers off the cutter'.",
  ask_boat: "Ask about one of our own boats, or those in her: what she is doing, how she gets on, why she has not gone or is not back, who is in her, when she will be away: 'what's the status of the cutter?', 'why is the cutter still here?', 'why isn't she back?'.",
  boat_gun: "Put the carronade or a twelve-pounder in the bow of one of our boats, to cover a party at the beach, or take it out of her: 'put the carronade in the launch', 'take the gun out of the launch'.",
  sound_men_first: "Order that the sound, fit or fighting men among the soldiers on the beach be brought off before the wounded, or that the wounded be left till last: 'send the fit men first', 'the wounded can wait'.",
  rock_light: "Have a lantern or light set by somebody ashore on the white rock, or at the mill, for the ship to steer by: 'ask the soldiers to put a lantern on the white rock'.",
  ask_heading: "Ask which way our own ship is heading or pointing, what course she is steering, or whether her head has come round to where it was ordered: 'what's our heading?', 'which way is she pointing?'.",
  // Taught at the re-record of 2026-12-31.
  shift_berth: "The ship is at anchor too near a bank or in a bad place, and is to be moved to a better berth and anchored again: 'shift her berth', 'move her farther from the bank'.",
} as const;

export type Verb = keyof typeof VERB_OPTIONS;
export const VERBS = Object.keys(VERB_OPTIONS) as Verb[];

/**
 * Three atomic questions for words that are not a sailing order (Jev answers atomic questions
 * better than one that mixes several conditions; docs/references/jev.md).
 */
const QUESTION = "The captain is asking a question rather than giving an order.";
const NEGATED = "The captain tells the officers not to do something, or not to do it yet.";
// Since every-order-understood.md O4 the guns, quarters, boarders, boats and signals are orders the game carries out, and not here.
// Since the re-record of 2026-12-11 engaging a vessel is an order (the engage verb: closing her and firing as they bear), and so are the colours, the pumps, repairs, towing and the prizes.
const OFF_TOPIC = "The captain's words are not an order or question about steering the ship, sailing her, handling or bending her sails, working her great guns or engaging a vessel with them, quarters, the grapnels and boarders, her boats, her colours, her signals and prizes, towing, the pumps, her damage, repairs and losses, or the vessels in sight. They are a greeting or remark, or concern something else: the crew's meals, drink or rest.";
const SEVERAL = "The captain gives two or more separate orders to be carried out one after the other. Crossing a vessel's stern and raking her is one order, not two.";

/** Plain descriptions of the sail plans, where the name alone may not say enough. */
const PRESET_NOTES: Record<string, string> = {
  "bare poles": "No sail set at all: everything taken in, furled or handed.",
  "storm staysails": "Only the storm staysails: storm canvas for a gale.",
  "close-reefed topsails": "The topsails reefed as far as they will go, every reef taken in, and little else.",
  "courses and close-reefed topsails": "The courses with close-reefed topsails.",
  "double-reefed topsails": "Topsails with two reefs, courses, jibs and spanker.",
  "double-reefed topsails and topgallants": "Double-reefed topsails with the topgallants set too.",
  "reefed topsails": "Topsails with one reef in them, courses, jibs and spanker.",
  "reefed topsails and topgallants": "Single-reefed topsails with the topgallants set too.",
  topsails: "The topsails, jibs and spanker only.",
  "plain sail": "The ordinary working sail: courses, topsails, topgallants, jibs and spanker.",
  // Its wording is part of every recorded Jev request: change it only with a live re-record.
  "all plain sail": "Every plain sail she has, royals and staysails included, but no studding sails.",
  "all sail": "All plain sail and the studding sails besides, alow and aloft: everything she has, for running or a chase.",
};

export interface ChoiceAnswer<L extends string = string> {
  choice: L;
  probabilities: Record<L, number>;
}

export interface JevAnswers {
  verb: ChoiceAnswer<Verb>;
  /** Probabilities that the words are a question, a negated order, or about something other than sailing. */
  question: number;
  negated: number;
  offTopic: number;
  /** Probability that the words hold more than one order. */
  multi: number;
  /** Which mark is named ("none" if no mark); asked only when marks are in sight. */
  mark?: ChoiceAnswer;
  /** Which sail plan is meant ("none" if no sail plan). */
  preset?: ChoiceAnswer;
}

/** The classifier step of the layered parse; and, optionally, the reader of the captain's replies to his officers (replies.ts). */
export interface Classifier {
  classify(clause: string, ctx: ParseContext): Promise<JevAnswers>;
  classifyReply?(asked: string, said: string): Promise<ChoiceAnswer<ReplyLabel>>;
}

type Criteria = Record<string, string>;
export interface JevQuestions {
  verb: { type: "choice"; instructions: string; criteria: Criteria };
  question: { type: "noul"; instructions: string };
  negated: { type: "noul"; instructions: string };
  offTopic: { type: "noul"; instructions: string };
  multi: { type: "noul"; instructions: string };
  mark?: { type: "choice"; instructions: string; criteria: Criteria };
  preset?: { type: "choice"; instructions: string; criteria: Criteria };
}

/** The questions for one clause, in the shape the TypeSafe API takes. */
export function jevQuestions(ctx: ParseContext): JevQuestions {
  const q: JevQuestions = {
    verb: { type: "choice", instructions: "The captain of a sailing warship, about 1800, gives an order to his officers. Which order is it?", criteria: { ...VERB_OPTIONS } },
    question: { type: "noul", instructions: QUESTION },
    negated: { type: "noul", instructions: NEGATED },
    offTopic: { type: "noul", instructions: OFF_TOPIC },
    multi: { type: "noul", instructions: SEVERAL },
  };
  if (ctx.marks.length) {
    q.mark = {
      type: "choice",
      instructions: "Which buoy, mark, boat or vessel do the captain's words name?",
      criteria: Object.fromEntries([
        ["none", "No buoy, mark, boat or vessel is named."],
        ...ctx.marks.map((m) => [markLabel(m.id), [m.name, ...m.aliases].join("; also called ")]),
      ]),
    };
  }
  if (ctx.presets.length) {
    q.preset = {
      type: "choice",
      instructions: "Which sail plan do the captain's words call for?",
      criteria: Object.fromEntries([
        ["none", "The words do not call for a sail plan."],
        ...ctx.presets.map((p) => [p, PRESET_NOTES[p] ?? p]),
      ]),
    };
  }
  return q;
}

/**
 * Mark ids as Jev labels. Prefixed, because JavaScript puts integer-like keys ("1", "2") before
 * all others, which would reorder the options and Jev leans toward the first.
 */
export const markLabel = (id: string) => `mark:${id}`;
export const markOfLabel = (label: string) => (label.startsWith("mark:") ? label.slice(5) : null);

/** The request body sent for a clause: also the key its recorded answer is filed under. */
export function jevRequest(clause: string, ctx: ParseContext) {
  return { state: { captain_says: clause }, questions: jevQuestions(ctx) };
}

/** Jev through the TypeSafe SDK. Reads the key from TYPESAFE_API_KEY unless one is given. */
export class TypeSafeClassifier implements Classifier {
  #client: Promise<{ systemOne: (r: unknown) => Promise<{ answers: Record<string, unknown> }> }>;
  readonly model: string;

  constructor(opts: { apiKey?: string; model?: string } = {}) {
    this.model = opts.model ?? "jev-1.14.0";
    this.#client = import("@typesafe-ai/sdk").then(({ TypeSafeClient }) =>
      new TypeSafeClient({ apiKey: opts.apiKey, defaultModel: this.model }) as never);
  }

  async classify(clause: string, ctx: ParseContext): Promise<JevAnswers> {
    const client = await this.#client;
    const { answers } = await client.systemOne(jevRequest(clause, ctx));
    return fromApi(answers);
  }

  async classifyReply(asked: string, said: string): Promise<ChoiceAnswer<ReplyLabel>> {
    const client = await this.#client;
    const { answers } = await client.systemOne(replyRequest(asked, said));
    const a = answers.reply as ChoiceAnswer<ReplyLabel>;
    return { choice: a.choice, probabilities: { ...a.probabilities } };
  }
}

/** The API's answers in our shape. */
export function fromApi(a: Record<string, unknown>): JevAnswers {
  const ch = (x: unknown): ChoiceAnswer | undefined =>
    x ? { choice: (x as ChoiceAnswer).choice, probabilities: { ...(x as ChoiceAnswer).probabilities } } : undefined;
  const out: JevAnswers = {
    verb: ch(a.verb) as ChoiceAnswer<Verb>,
    question: (a.question as { noul: number }).noul,
    negated: (a.negated as { noul: number }).noul,
    offTopic: (a.offTopic as { noul: number }).noul,
    multi: (a.multi as { noul: number }).noul,
  };
  const mark = ch(a.mark), preset = ch(a.preset);
  if (mark) out.mark = mark;
  if (preset) out.preset = preset;
  return out;
}
