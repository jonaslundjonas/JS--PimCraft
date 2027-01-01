// All text of the guide. Names are the ones used in the code; guide.js puts the
// pictures and numbers with them, and a test checks that nothing is forgotten.

export const PHONE_WORDS = 'This guide uses the words for a computer. On a phone, the tool button is the left click, the block button is the right click, and the grid button opens the inventory.';

export const START = [
    ['Move and look', 'Walk with W A S D and look around with the mouse. Press R to jump and hold Shift to run. On a phone, drag on the left side to walk and on the right side to look.'],
    ['Use your tool', 'Left click uses the tool in your hand: it mines blocks or hits an enemy. X and Z change the tool.'],
    ['Place a block', 'Right click places the block you chose in the bar at the bottom. Keys 1 to 9 or the mouse wheel choose another one.'],
    ['Open the inventory', 'Press B. Here are all tools, animals, food, blocks, furniture and moving tools. Click one and it is in your hand. Everything is free and never runs out.'],
    ['Use things', 'Right click also opens doors, feeds animals, sits on chairs, sleeps in beds, switches lamps and rides wagons. Hold Shift to place a block against such a thing instead.'],
    ['Fly', 'Press F to fly and F again to land. E goes up and Q goes down.'],
    ['Stay alive', 'In Adventure, enemies take your energy. Eat strawberries and other food to get it back. At zero you start again, but everything you built is still there.'],
    ['Save your world', 'Press Esc for the menu and choose Save World. It gives you a file. Load World opens it again. A phone also remembers the last world by itself. Exit Game takes you back to the page with all games.']
];

export const MODES = [
    ['Adventure', 'Enemies come, you have energy, and a dragon lives somewhere in the world. Choose Easy, Normal or Hard in the menu, also in the middle of a game.'],
    ['Build', 'No enemies and nothing can hurt you. You reach twice as far, can put animals in the world, and U takes back mistakes.'],
    ['Seasons', 'Spring has blossom, autumn has falling leaves and winter has snow. Change the season in the menu whenever you like.'],
    ['Music', 'The Track button or the K key changes the music. M and N switch music and sound on and off.']
];

export const TOOLS = {
    'Pickaxe': ['Mines one block at a time.', 'Point at a block and left click. Hold the button to go on.'],
    'Axe': ['Fells a whole tree at once.', 'Hit the trunk of a tree. On other blocks it works like the pickaxe.'],
    'Shovel': ['Digs soft ground 3 by 3.', 'For grass, dirt, sand, snow, gravel and clay. Other blocks go one at a time.'],
    'Mega Drill': ['Mines everything 3 by 3.', 'The fastest way to make a tunnel or a cave.'],
    'Bucket': ['Moves water and lava.', 'Click water or lava to fill it, then click the ground to pour it out. In a hole it goes on until the hole is full.'],
    'Fishing Rod': ['Catches fish to eat.', 'Point at the water close to a fish and click. The fish flies to you and gives energy.'],
    'Builder Wand': ['Builds a whole layer at once.', 'Point at a wall or floor and click: up to 5 by 5 blocks of the same kind are added on top.'],
    'Paint Roller': ['Turns blocks into other blocks.', 'Choose the new block in the bar at the bottom, then click a wall. It changes up to 3 by 3 blocks.'],
    'Grappling Hook': ['Pulls you to a faraway wall.', 'Aim at any block up to 45 blocks away and click. Jump to let go.'],
    'Lighter': ['Lights TNT from far away.', 'Aim at TNT up to 45 blocks away and click. Then stay away.'],
    'Sword': ['Quick and strong up close.', 'Click when an enemy is right in front of you. Hold the button to keep hitting.'],
    'Hammer': ['Hits everyone around the spot.', 'Slow, but it hurts all enemies within 3 blocks of where it lands. Good against a crowd.'],
    'Carrot Blaster': ['Shoots carrots.', 'Aim and click. Good for enemies you do not want to come close to.'],
    'Popcorn Bomb': ['A bomb you throw.', 'It flies in an arc and explodes. It also breaks blocks, and hurts you if you stand close.'],
    'Crossbow': ['The only weapon that hurts the dragon.', 'Arrows fly fast and far. The closer you are to the dragon, the more a hit hurts it.'],
    'Fireworks': ['Sends up a rocket.', 'Look up and click. Best at night. It hurts nobody.'],
    'Bubble Blower': ['Catches anyone in a bubble.', 'Hit an enemy, animal or bird and it floats up in a bubble for 30 seconds, unharmed. It does not work on the dragon or under water.']
};

// name of the class, name to show, text, how to beat it
export const ENEMIES = [
    ['bunny', 'Bunny', 'White with red eyes. It hops around peacefully until you come within 12 blocks, then it attacks. Bunnies love glowstone and torches.', 'Easy to beat with any weapon. Every 10 bunnies you beat bring the Bunny King.'],
    ['hotdog', 'Hot Dog', 'It does not hurt you. It dances, and runs away when it sees you.', 'Run after it and hit it with your tool or weapon: that gives you 25 energy.'],
    ['slime', 'Mustard Slime', 'A yellow jelly that bounces after you.', 'When you beat it, it splits into two small ones. Beat those too.'],
    ['evilfrog', 'Evil Frog', 'Big, purple and hungry. Its long tongue grabs you from 6 blocks away and pulls you in. Water does not stop it.', 'Keep your distance and shoot, or hide behind a wall.'],
    ['chili', 'Chili Spitter', 'Keeps away from you and spits fireballs. Its mouth glows just before it spits.', 'Step aside when it glows. Walls stop the fire.'],
    ['shadow', 'Shadow Bunny', 'Black and very fast: faster than you walk, but slower than you run.', 'It is afraid of glowstone and torches. Put some around your house.'],
    ['golem', 'Stone Golem', 'Looks like a rock until you come within 12 blocks. Slow, but it hits hard and takes many hits.', 'You can always run away from it. Shoot it from far away, or use bombs.'],
    ['king', 'Bunny King', 'The boss. He jumps high, shakes the ground where he lands, and calls more bunnies.', 'Jump at the moment he lands and the shock misses you. He leaves two hearts, a shield and double damage.'],
    ['dragon', 'Dragon', 'There is one in every world, about 150 blocks from where you start. Listen for its roar: the game tells you which way it is. It breathes fire and is very hard to beat.', 'Only arrows from the crossbow hurt it. Hide behind a wall or dive under water when it breathes fire. Keep moving and eat well.']
];

export const ANIMALS = {
    cow: 'Calm and big. Lives in green lands.',
    pig: 'Snuffles around in forests and swamps.',
    sheep: 'Comes in different colors. Does not mind the cold.',
    chicken: 'Flutters down instead of falling.',
    rabbit: 'Brown, harmless and quick. Do not mix it up with the white bunny.',
    llama: 'Wears a woven blanket. Lives in dry lands.',
    frog: 'Makes big leaps. Happy on land and in water.',
    fish: 'Lives in every lake. Place it in water. The fishing rod catches it.',
    turtle: 'Swims, and comes up for air. On land it walks slowly back to the water.',
    panda: 'Sits down to eat bamboo, and sometimes rolls over for fun.',
    monkey: 'Climbs trees in the jungle and jumps down again.',
    dachshund: 'Your loyal dog. It comes to you by itself and follows you on the ground. It waits when you fly, swim or go into a cave.',
    cat: 'Your loyal cat. It follows you just like the dog, and always lands on its feet.'
};
export const BIRD = 'Flocks fly by day and sleep at night. You can shoot them or catch them in a bubble. They come down for seeds, worms and treats.';
export const NOT_FOOD = 'Leaves no food behind.';

export const POWERS = {
    strawberry: 'Grows in the grass in Adventure. Walk close and it flies to you.',
    heart: 'Rare, but it gives a lot of energy.',
    shield: 'Nothing can hurt you for 10 seconds. Not even lava.',
    speed: 'You run much faster for 10 seconds.',
    power: 'All your weapons hurt twice as much for 10 seconds.'
};
export const ENERGY = 'Food can lift you up to 150 energy. Beaten animals leave food, and a night in a bed fills you up to 100.';

// One line about every tab of the inventory.
export const TAB_HELP = {
    'Animals': 'In Build mode: choose an animal, point at the ground and right click. Fish and turtles go into water. Wild animals come by themselves in both modes.',
    'Food': 'Point at an animal and right click to feed it, or put the food on the ground or in the water and wait. An animal that eats gets all its health back and shows hearts.',
    'Building': 'Strong blocks for walls, floors and towers. Right click to place them.',
    'House': 'Glass, roofs, stairs, doors and nice walls and floors for your house.',
    'Living room': 'Furniture turns to face you when you place it. Right click a seat to sit down; move to stand up.',
    'Bedroom': 'Right click a bed when it is dark to sleep until morning.',
    'Kitchen + bath': 'Put these along a wall. Right click the ones with water.',
    'Decoration': 'Right click lamps, screens, the fireplace and curtains to switch them on and off. Paintings and clocks need a wall, small things need a flat top.',
    'Moving tools': 'Rails with wagons, spring boards, elevators and turntables.',
    'Fences': 'No animal can get over a fence or a wall, but you can jump over them. They join up by themselves.',
    'Water + lava': 'Liquids flow down and fill holes. Where water meets lava it turns to stone.',
    'Light': 'For caves and for the night. Glowstone and torches also keep Shadow Bunnies away.',
    'TNT': 'Right click TNT with another block in your hand to light it, or use the lighter. Then run. One TNT lights the next.',
    'Nature': 'Everything the landscape is made of.',
    'Colors': 'Bright, plain blocks for pictures and patterns.'
};

const stairs = 'Stairs go up in the direction you look.';
const slab = 'Half a block high. Place it low or high; two together make a whole block.';
const bed = 'Two blocks long. Sleep here when it is dark: you wake up in the morning with full energy.';
const sofa = 'Put some side by side and they become one long sofa.';
const table = 'Tables side by side share their legs. Put a lamp, flowers or dinner on top.';
const rug = 'Lay it on the floor, as many as you like.';
const curtains = 'Hang them in front of a window. Right click to open or close them.';
const painting = 'Hang it on a wall.';
const leaves = 'For trees and hedges. They change with the seasons.';
const evergreen = 'For trees and hedges.';
const log = 'The trunk of a tree. Looks great as a corner post.';
const tinted = 'Colored glass you can see through.';
const wall = 'Wallpaper for the inside of your house.';
const color = 'A plain colored block.';

export const ITEMS = {
    brick: 'Classic red bricks.', planks: 'Warm wooden boards. Good for everything.', cobble: 'Rough stones. Also made when lava flows into water.', marble: 'White and elegant.',
    gold: 'Shiny and heavy. For treasure rooms.', planks_dark: 'Dark wooden boards.', planks_birch: 'Light wooden boards.', mossy: 'Old stones with moss, for ruins.',
    stone_bricks: 'Neat stone blocks, for castles.', sandstone: 'Yellow stone from the desert.', iron: 'Smooth grey metal.', diamond: 'The most precious block of all.',
    terracotta: 'Burnt clay from the red hills.', terracotta_light: 'Light burnt clay.', terracotta_dark: 'Dark burnt clay.',
    glass: 'Clear glass for big windows.', glass_blue: tinted, glass_red: tinted, glass_green: tinted, glass_yellow: tinted,
    bookshelf: 'A whole block full of books.', roof: 'Red roof tiles.', wallpaper_blue: wall, wallpaper_rose: wall, wallpaper_green: wall, wallpaper_cream: wall,
    parquet: 'A wooden floor with a pattern.', floor_tiles: 'Black and white, for a kitchen.', bath_tiles: 'Blue and white, for a bathroom.',
    door: 'Two blocks high. Right click to open and close it. Animals and enemies stay out.', window: 'A thin window. Several in a row line up.', ladder: 'Needs a wall. Walk against it to climb; hold Shift to stay where you are.',
    chair: 'Right click to sit down.', chair_dark: 'Right click to sit down.', chair_white: 'Right click to sit down.', stool: 'A small seat without a back.',
    armchair_green: 'The best seat in front of the fire.', armchair_brown: 'The best seat in front of the fire.', sofa_red: sofa, sofa_blue: sofa, sofa_grey: sofa,
    table_oak: table, table_dark: table, table_white: table, coffee_table: 'A low table for in front of the sofa.', desk: 'With drawers. Put the computer on it.',
    bed_red: bed, bed_blue: bed, bed_pink: bed, bed_green: bed, nightstand: 'Goes next to the bed. Put a table lamp on it.', dresser: 'Three drawers. The TV fits on top.',
    wardrobe: 'Two blocks high.', bookcase: 'Two blocks high and full of books.', wall_shelf: 'Hangs on a wall, with books and a plant.',
    counter: 'Put several in a row for a real kitchen.', sink: 'Right click for water.', stove: 'Right click to switch the heat on and off.', fridge: 'Two blocks high.',
    kitchen_cabinet: 'Hangs on the wall above the counter.', washer: 'A washing machine.', toilet: 'Right click to flush.', washbasin: 'Right click for water. Hang a mirror above it.',
    bathtub: 'Two blocks long, with bubbles. Right click for water.', fruit_bowl: 'For on the table.', dinner: 'For on the table. Only to look at.',
    tv: 'Needs a flat top to stand on. Right click to switch it on.', computer: 'Needs a flat top to stand on. Right click to switch it on.', radio: 'Right click for the next music track.',
    piano: 'Right click to play a note. Hold the button for a tune.', fireplace: 'Gives warm light. Right click to put the fire out or light it again.',
    floor_lamp: 'Two blocks high. Right click to switch it.', table_lamp: 'For on a table or nightstand. Right click to switch it.', ceiling_lamp: 'Point at the ceiling to hang it. Right click to switch it.', candles: 'A cosy light for on the table.',
    rug_red: rug, rug_blue: rug, rug_green: rug, rug_cream: rug, curtains_red: curtains, curtains_blue: curtains, curtains_white: curtains,
    painting_sunset: painting, painting_boat: painting, painting_bunny: painting, painting_flowers: painting, mirror: 'Hang it on a wall, above the washbasin for example.',
    wall_clock: 'Hang it on a wall. Right click to read the time in the game.', plant_pot: 'A green plant for the corner.', flower_vase: 'Needs a flat top to stand on.', aquarium: 'With two fish that never need food.', teddy: 'A soft friend for on the bed or shelf.',
    rail: 'Lay them one after another on solid ground. They bend by themselves, climb cliffs up to 4 blocks high, and go down into valleys and caves. Leave a block free between two tracks.',
    rail_stop: 'For both ends of the track, level with the last rail. The wagon waits 3 seconds and goes back, and everything in it falls off: blocks, animals and you.',
    wagon: 'Put it on rails and it starts running. Right click with a block to load it, up to 4 on top of each other. Right click with rails or a wagon in your hand to ride; jump to get out. Hit it with a tool to unload or remove it. It also picks up animals on the track.',
    spring_low: 'Step on it and fly 8 blocks up. It works on land animals and enemies too.', spring_mid: 'Step on it and fly 22 blocks up.', spring_high: 'Step on it and fly 60 blocks up into the sky.',
    elevator: 'Stand on it, hold E to go up and Q to go down. On a phone, use the arrow buttons. Put up to 7 by 7 side by side for a big one. The shaft above must be empty.',
    elevator_button: 'Hang one on the wall at every floor, at most 4 blocks from the shaft. Right click and the elevator comes to you.',
    turntable_small: '3 blocks across. See the normal turntable.', turntable: '5 blocks across. Everything you build on it turns with it, and so do you. Right click its side for fast, off and slow. You can build while it turns.', turntable_large: '9 blocks across: room for a whole house.',
    fence: 'Keeps your animals in.', fence_dark: 'Keeps your animals in.', fence_white: 'Keeps your animals in.', wall_cobble: 'A stone wall, just as safe as a fence.', gate: 'A door in your fence. Right click to open and close it.',
    water_spring: 'Gives water forever, for a fountain or waterfall.', lava_spring: 'Gives lava forever. Keep your distance!',
    water: 'Flows down and fills a hole to the edge. Two next to each other make an endless pool. You can swim and dive.', lava: 'Deadly. It takes all your energy in a few seconds, and animals do not survive it. It gives light.',
    glowstone: 'The brightest block. Bunnies love it, Shadow Bunnies fear it.', crystal: 'Cool blue light.', pumpkin: 'A lantern with a friendly face.', lamp: 'A bright block for ceilings.', torch: 'Stands on the floor or hangs on a wall. Keeps Shadow Bunnies away.',
    tnt: 'Blows a hole about 4 blocks deep in every direction.', mega_tnt: 'Almost twice as big. Run far away! Only obsidian survives.',
    grass: 'The green ground. Flowers and plants grow on it.', dirt: 'Plain brown earth.', stone: 'What mountains are made of.', wood: log, leaves, stone_dark: 'A darker stone, for floors and patterns.', stone_black: 'Nearly black stone.',
    sand: 'From beaches and deserts.', snow: 'White and soft.', ice: 'Very slippery. Make a skating rink.', jelly: 'Very bouncy. Fall on it and you fly up again.', birch: log, gravel: 'Loose grey stones, for paths.', clay: 'Smooth grey-blue ground, easy to dig.',
    snow_grass: 'Ground with snow on top.', obsidian: 'The hardest block: even TNT cannot break it. It is made when water reaches a lava source.', coal_ore: 'Found in caves.', iron_ore: 'Found in caves.', gold_ore: 'Found deep in caves.', diamond_ore: 'Rare. Found deepest of all.',
    hay: 'A bale of hay for your farm. This is a block; the food is called Hay bundle.', leaves_birch: leaves, leaves_spruce: evergreen, leaves_jungle: evergreen, leaves_acacia: evergreen, spruce: log, acacia: log, cactus: 'From the desert. It does not sting.', red_sand: 'From the red hills.',
    red: color, blue: color, orange: color, purple: color, green: color, yellow: color, pink: color, cyan: color, white: color
};

// Stairs and slabs share their text.
export const textFor = block => ITEMS[block.name] || (block.kind === 'stairs' ? stairs : block.kind === 'slab' ? slab : '');
