const fs = require('fs');
const path = require('path');

// Years: 2021-2033
const years = [2021, 2022, 2023, 2024, 2025, 2026, 2027, 2028, 2029, 2030, 2031, 2032, 2033];

// US-only geography (no regions)
const geography = "U.S.";

// Segment definitions (market share splits sum to 1 per type)
const segmentTypes = {
  "By Program Type": {
    "Academic Support and Homework Help": 0.12,
    "STEM and Science Enrichment": 0.14,
    "Coding, Robotics and Computational Learning": 0.11,
    "Language Arts and Literacy Enrichment": 0.12,
    "Arts, Creativity and Performing Arts": 0.10,
    "Social and Emotional Learning (SEL) and Life Skills": 0.11,
    "Leadership and Character Development": 0.08,
    "Sports, Fitness and Recreation": 0.10,
    "Environmental and Outdoor Education": 0.12
  },
  "By Age Group": {
    "Early Childhood (Ages 3 to 5)": 0.18,
    "Elementary School (Ages 6 to 10)": 0.38,
    "Middle School (Ages 11 to 13)": 0.26,
    "High School (Ages 14 to 18)": 0.18
  },
  "By Delivery Model": {
    "School-Based Programs": 0.28,
    "Community-Based Programs": 0.22,
    "Private Center-Based Programs": 0.17,
    "Online Programs": 0.18,
    "Hybrid Programs": 0.15
  },
  "By Customer Type (Payer-Focused)": {
    "Parents and Guardians": 0.32,
    "Educational Institutions": 0.28,
    "Non-Profit Organizations": 0.12,
    "Government and Public Agencies": 0.17,
    "Corporate and Employer Sponsors": 0.11
  },
  "By End-User (End Customer)": {
    "Students (General Population)": 0.58,
    "Students with Special Educational Needs (SEN)": 0.17,
    "Gifted and Advanced Learners": 0.13,
    "English Language Learners (ELL)": 0.12
  },
  "By State": {
    "California": 0.15,
    "Texas": 0.12,
    "Florida": 0.09,
    "New York": 0.09,
    "Chicago and Rest of Illinois": 0.11,
    "Georgia": 0.08,
    "Pennsylvania": 0.08,
    "Ohio": 0.08,
    "Rest of U.S. States": 0.2
  }
};

// US base value (USD Million) for 2021
const baseValue = 450;

// Growth rate (CAGR) for US
const growthRate = 0.125;

// Segment-specific growth multipliers (relative to regional base CAGR)
const segmentGrowthMultipliers = {
  "By Program Type": {
    "Academic Support and Homework Help": 0.95,
    "STEM and Science Enrichment": 1.12,
    "Coding, Robotics and Computational Learning": 1.22,
    "Language Arts and Literacy Enrichment": 0.92,
    "Arts, Creativity and Performing Arts": 1.06,
    "Social and Emotional Learning (SEL) and Life Skills": 1.08,
    "Leadership and Character Development": 1.03,
    "Sports, Fitness and Recreation": 1.04,
    "Environmental and Outdoor Education": 1.10
  },
  "By Age Group": {
    "Early Childhood (Ages 3 to 5)": 0.98,
    "Elementary School (Ages 6 to 10)": 1.02,
    "Middle School (Ages 11 to 13)": 1.06,
    "High School (Ages 14 to 18)": 1.11
  },
  "By Delivery Model": {
    "School-Based Programs": 0.96,
    "Community-Based Programs": 1.01,
    "Private Center-Based Programs": 1.04,
    "Online Programs": 1.28,
    "Hybrid Programs": 1.16
  },
  "By Customer Type (Payer-Focused)": {
    "Parents and Guardians": 1.03,
    "Educational Institutions": 0.98,
    "Non-Profit Organizations": 1.06,
    "Government and Public Agencies": 1.02,
    "Corporate and Employer Sponsors": 1.14
  },
  "By End-User (End Customer)": {
    "Students (General Population)": 1.00,
    "Students with Special Educational Needs (SEN)": 1.12,
    "Gifted and Advanced Learners": 1.18,
    "English Language Learners (ELL)": 1.15
  },
  "By State": {
    "California": 1.12,
    "Texas": 1.1,
    "Florida": 1.08,
    "New York": 1.09,
    "Chicago and Rest of Illinois": 1.0,
    "Georgia": 1.04,
    "Pennsylvania": 0.99,
    "Ohio": 0.98,
    "Rest of U.S. States": 0.94
  }
};

// Volume multiplier: units per USD Million (enrollment units per $1M for education programs)
const volumePerMillionUSD = 1200;

// Seeded pseudo-random for reproducibility
let seed = 42;
function seededRandom() {
  seed = (seed * 16807 + 0) % 2147483647;
  return (seed - 1) / 2147483646;
}

function addNoise(value, noiseLevel = 0.03) {
  return value * (1 + (seededRandom() - 0.5) * 2 * noiseLevel);
}

function roundTo1(val) {
  return Math.round(val * 10) / 10;
}

function roundToInt(val) {
  return Math.round(val);
}

function generateTimeSeries(baseValue, growthRate, roundFn) {
  const series = {};
  for (let i = 0; i < years.length; i++) {
    const year = years[i];
    const rawValue = baseValue * Math.pow(1 + growthRate, i);
    series[year] = roundFn(addNoise(rawValue));
  }
  return series;
}

function generateData(isVolume) {
  const data = {};
  const roundFn = isVolume ? roundToInt : roundTo1;
  const multiplier = isVolume ? volumePerMillionUSD : 1;
  const usBase = baseValue * multiplier;

  // Generate US-only data
  data[geography] = {};
  for (const [segType, segments] of Object.entries(segmentTypes)) {
    data[geography][segType] = {};
    for (const [segName, share] of Object.entries(segments)) {
      const segGrowth = growthRate * segmentGrowthMultipliers[segType][segName];
      const segBase = usBase * share;
      data[geography][segType][segName] = generateTimeSeries(segBase, segGrowth, roundFn);
    }
  }

  return data;
}

// Generate both datasets
seed = 42;
const valueData = generateData(false);
seed = 7777;
const volumeData = generateData(true);

// Write files
const outDir = path.join(__dirname, 'public', 'data');
fs.writeFileSync(path.join(outDir, 'value.json'), JSON.stringify(valueData, null, 2));
fs.writeFileSync(path.join(outDir, 'volume.json'), JSON.stringify(volumeData, null, 2));

console.log('Generated value.json and volume.json successfully');
console.log('Geographies:', Object.keys(valueData));
console.log('Segment types:', Object.keys(valueData['U.S.']));
console.log('Sample - U.S., By Program Type:', JSON.stringify(valueData['U.S.']['By Program Type'], null, 2));
