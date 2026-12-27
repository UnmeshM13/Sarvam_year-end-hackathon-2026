export interface SupplementSource {
  title: string;
  url: string;
}

export interface SupplementGuideItem {
  id: string;
  name: string;
  whatItIs: string;
  foodReplacement: string;
  roughCost: string;
  cautions: string;
  sources: SupplementSource[];
}

export const FOOD_FIRST_BANNER = {
  title: "Food first — supplements are optional",
  body: "Whole Indian foods (dal, soya, paneer, curd, eggs, fish, chicken, sunlight) cover almost everything most adults need. This guide has no brands, no sales links, no steroids, and no personal doses. Ask a doctor before starting any supplement.",
};

export const SUPPLEMENT_GUIDE: SupplementGuideItem[] = [
  {
    id: "protein-powder",
    name: "Whey or Plant Protein Powder",
    whatItIs:
      "Concentrated protein filtered from milk (whey/casein) or extracted from peas, soy, or rice. It is simply a convenient packaged food, not a muscle-building drug.",
    foodReplacement:
      "Yes — whole foods like soya chunks, dal + rice, chana, paneer, curd, eggs, chicken, or fish can completely replace protein powder.",
    roughCost: "Estimate: ₹1,800–₹2,800 per kg (~₹60–₹95 per scoop).",
    cautions:
      "Check for dairy or soy allergies. Avoid unverified powders with unknown ingredients. Not needed if your daily meals already meet your protein target.",
    sources: [
      {
        title: "ICMR-NIN Dietary Guidelines for Indians (2024)",
        url: "https://www.nin.res.in/dietaryguidelines/pdfjs/locale/DGI07052024P.pdf",
      },
      {
        title: "ISSN Position Stand: Protein and Exercise",
        url: "https://jissn.biomedcentral.com/articles/10.1186/s12970-017-0177-8",
      },
    ],
  },
  {
    id: "creatine",
    name: "Creatine Monohydrate",
    whatItIs:
      "A naturally occurring compound stored in muscle to help short bursts of high-intensity effort (like heavy sets). Small amounts exist in meat and fish.",
    foodReplacement:
      "Partially for meat/fish eaters, though typical saturation levels are hard to reach from food alone. Still completely optional — you can build strength and muscle without it.",
    roughCost: "Estimate: ₹700–₹1,200 for 250 g.",
    cautions:
      "Stay well hydrated. Anyone with kidney disease or taking kidney-affecting medication must consult a doctor first.",
    sources: [
      {
        title: "ISSN Position Stand: Creatine Supplementation Safety & Efficacy",
        url: "https://jissn.biomedcentral.com/articles/10.1186/s12970-017-0173-z",
      },
    ],
  },
  {
    id: "vitamin-d",
    name: "Vitamin D",
    whatItIs:
      "A fat-soluble vitamin your skin produces from sunlight, important for bone and muscle function.",
    foodReplacement:
      "Regular safe sunlight exposure plus fortified milk or eggs helps, though low Vitamin D is common indoors. A blood test with a doctor is the right way to check.",
    roughCost: "Estimate: ₹50–₹200 per month if advised by a doctor.",
    cautions:
      "Taking high amounts unnecessarily can build up and cause harm. Confirm deficiency via a blood test and follow a doctor's advice.",
    sources: [
      {
        title: "NIH Office of Dietary Supplements — Vitamin D",
        url: "https://ods.od.nih.gov/factsheets/VitaminD-Consumer/",
      },
    ],
  },
  {
    id: "vitamin-b12",
    name: "Vitamin B12",
    whatItIs:
      "An essential water-soluble vitamin needed for nerve function and red blood cell production.",
    foodReplacement:
      "Yes for dairy/egg/meat eaters (milk, curd, paneer, eggs, fish, chicken). Strict vegans and some vegetarians often need fortified foods or medical guidance.",
    roughCost: "Estimate: ₹40–₹150 per month.",
    cautions:
      "If you feel persistent fatigue, numbness, or tingling, see a doctor for a blood test rather than self-diagnosing.",
    sources: [
      {
        title: "NIH Office of Dietary Supplements — Vitamin B12",
        url: "https://ods.od.nih.gov/factsheets/VitaminB12-Consumer/",
      },
    ],
  },
  {
    id: "omega-3",
    name: "Omega-3 Fatty Acids (EPA/DHA)",
    whatItIs:
      "Essential polyunsaturated fats involved in heart, joint, and general health.",
    foodReplacement:
      "Yes — eating fish (such as rohu, mackerel, or sardines) twice a week, or flaxseeds, chia seeds, and walnuts for vegetarian diets.",
    roughCost: "Estimate: ₹300–₹700 per month (if using a supplement).",
    cautions:
      "Consult a doctor before using fish-oil or algal-oil capsules if you take blood thinners or have an upcoming surgery.",
    sources: [
      {
        title: "NIH Office of Dietary Supplements — Omega-3",
        url: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-Consumer/",
      },
    ],
  },
];
