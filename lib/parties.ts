export interface Party {
  id: string;
  name: string;
  nameBn: string;
  symbol: string; // path to image in /symbols/
  color: string;
  chairperson: string;
}

export const parties: Party[] = [
  {
    id: "bnp",
    name: "Bangladesh Nationalist Party",
    nameBn: "বাংলাদেশ জাতীয়তাবাদী দল",
    symbol: "/symbols/bnp.svg",
    color: "#e0242a",
    chairperson: "Tarique Rahman",
  },
  {
    id: "ji",
    name: "Bangladesh Jamaat-e-Islami",
    nameBn: "বাংলাদেশ জামায়াতে ইসলামী",
    symbol: "/symbols/ji.png",
    color: "#2d7d2d",
    chairperson: "Shafiqur Rahman",
  },
  {
    id: "ncp",
    name: "National Citizen Party",
    nameBn: "জাতীয় নাগরিক পার্টি",
    symbol: "/symbols/ncp.svg",
    color: "#e91e63",
    chairperson: "Nahid Islam",
  },
  {
    id: "jp",
    name: "Jatiya Party",
    nameBn: "জাতীয় পার্টি",
    symbol: "/symbols/jp.png",
    color: "#f5a623",
    chairperson: "Ghulam Muhammed Quader",
  },
  {
    id: "iab",
    name: "Islami Andolan Bangladesh",
    nameBn: "ইসলামী আন্দোলন বাংলাদেশ",
    symbol: "/symbols/iab.svg",
    color: "#4caf50",
    chairperson: "Syed Rezaul Karim",
  },
  {
    id: "gop",
    name: "Gono Odhikar Parishad",
    nameBn: "গণ অধিকার পরিষদ",
    symbol: "/symbols/gop.png",
    color: "#ff5722",
    chairperson: "Nurul Haq Nur",
  },
  {
    id: "cpb",
    name: "Communist Party of Bangladesh",
    nameBn: "বাংলাদেশের কমিউনিস্ট পার্টি",
    symbol: "/symbols/cpb.svg",
    color: "#b71c1c",
    chairperson: "Ruhin Hossain Prince",
  },
  {
    id: "gf",
    name: "Gono Forum",
    nameBn: "গণফোরাম",
    symbol: "/symbols/gf.png",
    color: "#ff9800",
    chairperson: "Dr. Kamal Hossain",
  },
  {
    id: "no",
    name: "Nagorik Oikya",
    nameBn: "নাগরিক ঐক্য",
    symbol: "/symbols/no.png",
    color: "#1565c0",
    chairperson: "Mahmudur Rahman Manna",
  },
  {
    id: "km",
    name: "Bangladesh Khelafat Majlis",
    nameBn: "বাংলাদেশ খেলাফত মজলিস",
    symbol: "/symbols/km.png",
    color: "#795548",
    chairperson: "Mawlana Mamunul Haque",
  },
  {
    id: "ldp",
    name: "Liberal Democratic Party",
    nameBn: "উদার গণতান্ত্রিক দল",
    symbol: "/symbols/ldp.png",
    color: "#7b1fa2",
    chairperson: "Oli Ahmad",
  },
];
