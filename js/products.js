const PRODUCTS = [
  {
    id: "pedigree-adult",
    name: "Pedigree Adult Chicken & Veg",
    category: "food",
    pet: "dog",
    price: 7800,
    size: "15 kg bag",
    rating: 4.8,
    reviews: 126,
    badge: "Staff pick",
    cutout: true,
    image: "image/food1.png",
    description:
      "Complete, balanced dry food for adult dogs with chicken, vegetables, and the five signs of good health. A reliable everyday bowl.",
  },
  {
    id: "royal-canin-mini",
    name: "Royal Canin Mini Adult",
    category: "food",
    pet: "dog",
    price: 6900,
    size: "8 kg bag",
    rating: 4.9,
    reviews: 74,
    cutout: true,
    image: "image/food2.png",
    description:
      "Small-kibble nutrition for dogs up to 10 kg. Supports steady energy and a happy gut, sized for little jaws.",
  },
  {
    id: "cat-turkey",
    name: "Whiskas Chicken Flavour",
    category: "food",
    pet: "cat",
    price: 1650,
    size: "1.2 kg bag",
    rating: 4.7,
    reviews: 89,
    badge: "Best seller",
    cutout: true,
    image: "image/weekfood.png",
    description:
      "Crunchy chicken-flavoured bites with vitamins and minerals for adult cats. Light enough for lounge cats, rich enough to love.",
  },
  {
    id: "puppy-chicken",
    name: "First Year Chicken",
    category: "food",
    pet: "dog",
    price: 3200,
    size: "3 kg bag",
    rating: 4.9,
    reviews: 64,
    image:
      "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80",
    description:
      "Small-bite puppy food with DHA for developing minds and calcium for growing bones. The bowl they will race toward.",
  },
  {
    id: "rope-ball",
    name: "Rubber Ball on a Rope",
    category: "toys",
    pet: "dog",
    price: 1450,
    size: "Medium",
    rating: 4.8,
    reviews: 188,
    badge: "New",
    cutout: true,
    image: "image/toy1.png",
    description:
      "A bouncy natural-rubber ball threaded on a thick cotton rope. Fetch, tug, and toss in one toy that survives the garden.",
  },
  {
    id: "hemp-rope",
    name: "Hemp Rope Knot",
    category: "toys",
    pet: "dog",
    price: 950,
    size: "One size",
    rating: 4.6,
    reviews: 203,
    image:
      "https://images.unsplash.com/photo-1535294435445-d81cd14d2b2d?auto=format&fit=crop&w=900&q=80",
    description:
      "Natural hemp rope, triple-knotted for tug and chew. Tough enough for enthusiastic jaws, gentle on gums.",
  },
  {
    id: "feather-wand",
    name: "Cat Teaser Wand",
    category: "toys",
    pet: "cat",
    price: 450,
    size: "90 cm wand",
    rating: 4.8,
    reviews: 171,
    badge: "New",
    cutout: true,
    image: "image/weektoy.png",
    description:
      "A long flexible wand with replaceable feathers. Turns any hallway into a hunting ground.",
  },
  {
    id: "mouse-trio",
    name: "Catnip Mouse Trio",
    category: "toys",
    pet: "cat",
    price: 600,
    size: "Pack of 3",
    rating: 4.5,
    reviews: 142,
    image:
      "https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=900&q=80",
    description:
      "Three felt mice stuffed with garden catnip. Small enough to stash, loud enough to hear under the sofa.",
  },
  {
    id: "cloud-bed",
    name: "Cloud Loft Bed",
    category: "beds",
    pet: "dog",
    price: 4850,
    size: "Medium · 70 cm",
    rating: 4.9,
    reviews: 97,
    badge: "Staff pick",
    image: "image/weekbed.png",
    description:
      "Orthopedic foam wrapped in a washable cover. Deep enough to nest, firm enough for ageing hips.",
  },
  {
    id: "cat-cave",
    name: "Snug Cave Cat Bed",
    category: "beds",
    pet: "cat",
    price: 3600,
    size: "45 cm",
    rating: 4.8,
    reviews: 61,
    cutout: true,
    image: "image/bed1.png",
    description:
      "A hooded linen-look cave lined with plush faux fur. The hiding spot every cat secretly wants.",
  },
  {
    id: "oval-bolster",
    name: "Oval Bolster Bed",
    category: "beds",
    pet: "dog",
    price: 4200,
    size: "Large · 85 cm",
    rating: 4.7,
    reviews: 83,
    cutout: true,
    image: "image/bed2.png",
    description:
      "Raised bolster sides for chin-resting and a soft fleece base. Machine-washable for muddy-paw season.",
  },
  {
    id: "paw-lounger",
    name: "Paw Print Lounger",
    category: "beds",
    pet: "all",
    price: 3900,
    size: "Medium · 65 cm",
    rating: 4.6,
    reviews: 49,
    cutout: true,
    image: "image/bed3.png",
    description:
      "A low-walled rectangular lounger with a matching paw-print cushion. Easy to step into for small dogs and cats.",
  },
  {
    id: "window-perch",
    name: "Sunbeam Window Perch",
    category: "beds",
    pet: "cat",
    price: 2900,
    size: "One size",
    rating: 4.7,
    reviews: 58,
    image:
      "https://images.unsplash.com/photo-1513360371669-4adf3dd7dff8?auto=format&fit=crop&w=900&q=80",
    description:
      "Suction-mounted perch with a plush pad. Built for bird-watching and late-afternoon naps.",
  },
  {
    id: "ceramic-bowls",
    name: "Stoneware Bowl Set",
    category: "accessories",
    pet: "all",
    price: 1400,
    size: "Set of 2",
    rating: 4.6,
    reviews: 81,
    image:
      "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=900&q=80",
    description:
      "Two weighted ceramic bowls with a rubber foot. No skidding, no plastic aftertaste.",
  },
  {
    id: "leather-collar",
    name: "Bridle Leather Collar",
    category: "accessories",
    pet: "dog",
    price: 1800,
    size: "S · M · L",
    rating: 4.8,
    reviews: 73,
    image:
      "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=900&q=80",
    description:
      "Vegetable-tanned leather that softens with wear. Solid brass hardware and a quiet tag ring.",
  },
  {
    id: "rain-coat",
    name: "Trail Raincoat",
    category: "accessories",
    pet: "dog",
    price: 2600,
    size: "S · M · L",
    rating: 4.4,
    reviews: 44,
    image:
      "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80",
    description:
      "Packable shell with a leash portal and reflective trim. For the friend who still wants the walk in long-rains season.",
  },
  {
    id: "dental-chews",
    name: "Orchard Dental Chews",
    category: "treats",
    pet: "dog",
    price: 850,
    size: "Pack of 12",
    rating: 4.5,
    reviews: 118,
    image:
      "https://images.unsplash.com/photo-1568640347023-a616a30bc3bd?auto=format&fit=crop&w=900&q=80",
    description:
      "Apple and mint chews that scrape plaque while they snack. Vet-formulated, oven-baked, no mystery meal.",
  },
  {
    id: "calm-bites",
    name: "Evening Calm Bites",
    category: "treats",
    pet: "dog",
    price: 1100,
    size: "200 g pouch",
    rating: 4.7,
    reviews: 90,
    badge: "New",
    image:
      "https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=900&q=80",
    description:
      "Chamomile and hemp seed bites for fireworks, travel, and thunderstorms. Soft, small, and easy to hide in a pocket.",
  },
  {
    id: "salmon-treats",
    name: "Freeze-Dried Salmon",
    category: "treats",
    pet: "cat",
    price: 950,
    size: "60 g tub",
    rating: 4.9,
    reviews: 155,
    badge: "Best seller",
    image:
      "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=900&q=80",
    description:
      "Single-ingredient salmon flakes. A high-value yes for training, pill-wrapping, or pure spoiling.",
  },
  {
    id: "slicker-brush",
    name: "Silicone Bath Massage Brush",
    category: "grooming",
    pet: "all",
    price: 750,
    size: "One size",
    rating: 4.6,
    reviews: 67,
    image: "image/weekgroom.png",
    description:
      "Soft silicone bristles that work shampoo deep into the coat and turn bath time into a massage.",
  },
  {
    id: "pin-slicker",
    name: "Soft-Pin Slicker Brush",
    category: "grooming",
    pet: "all",
    price: 980,
    size: "One size",
    rating: 4.7,
    reviews: 58,
    cutout: true,
    image: "image/groom1.jpg",
    description:
      "Fine pins with rounded tips lift loose undercoat without the scratch. A comfortable grip for long brushing sessions.",
  },
  {
    id: "oat-shampoo",
    name: "Oat & Honey Wash",
    category: "grooming",
    pet: "dog",
    price: 1200,
    size: "500 ml",
    rating: 4.8,
    reviews: 52,
    image:
      "https://images.unsplash.com/photo-1526336024174-e58f5cdd8e13?auto=format&fit=crop&w=900&q=80",
    description:
      "A low-suds wash for sensitive skin. Oat, honey, and a scent that fades by the time you reach the towel.",
  },
];

const CATEGORIES = [
  { id: "all", label: "All goods" },
  { id: "food", label: "Food" },
  { id: "toys", label: "Toys" },
  { id: "beds", label: "Beds" },
  { id: "treats", label: "Treats" },
  { id: "grooming", label: "Grooming" },
  { id: "accessories", label: "Gear" },
];

/* Per-aisle copy used on the product page. */
const CATEGORY_INFO = {
  food: {
    details: ["Complete and balanced daily nutrition", "Resealable bag keeps kibble fresh", "Sealed stock, checked for expiry on arrival"],
    care: "Switch foods over 7–10 days, mixing a little more of the new food each day. Always leave fresh water out.",
  },
  toys: {
    details: ["Checked for loose parts before shelving", "Tested by our staff animals", "Easy to rinse clean"],
    care: "Supervise play and retire the toy once it starts to come apart. Rotate toys weekly to keep them interesting.",
  },
  beds: {
    details: ["Removable, washable cover", "Non-slip base", "Holds its shape after washing"],
    care: "Shake out daily, wash the cover cold every two weeks, and air-dry in the shade.",
  },
  treats: {
    details: ["Short, readable ingredient list", "Portion-friendly sizes", "Great for training rewards"],
    care: "Treats should stay under 10% of the daily diet. Store sealed in a cool, dry place.",
  },
  grooming: {
    details: ["Gentle on skin and coat", "Comfortable grip", "Suitable for most coat types"],
    care: "Brush in the direction of hair growth. Rinse tools after use and let them dry fully.",
  },
  accessories: {
    details: ["Sturdy hardware", "Sized for a proper fit", "Built for daily use"],
    care: "Check fit monthly: two fingers should slide under a collar or harness. Wipe clean with a damp cloth.",
  },
};

const SAMPLE_REVIEWS = [
  { name: "Wanjiku M.", stars: 5, text: "Exactly as described, and the parcel arrived the same afternoon. Will reorder." },
  { name: "Kevin O.", stars: 5, text: "Asked the team for advice in store and this was their pick. They were right." },
  { name: "Achieng", stars: 4, text: "Good quality for the price. Took my pup a day to warm up to it, now it is his favourite." },
];

const WEEK_PICKS = ["cat-turkey", "slicker-brush", "cloud-bed", "feather-wand"];

const FREE_DELIVERY_AT = 5000;
const DELIVERY_FEE = 300;

function getProductById(id) {
  return PRODUCTS.find((product) => product.id === id);
}

function categoryLabel(id) {
  return CATEGORIES.find((category) => category.id === id)?.label || id;
}

function formatPrice(value) {
  return `KSh ${Math.round(Number(value)).toLocaleString("en-KE")}`;
}
