const { PrismaClient } = require('./node_modules/@prisma/client');
const prisma = new PrismaClient();

const BRANCH = 'V-TECH SOLUTIONS';

const PROGRAM_TYPES = [
  {
    name: 'Undergraduate (UG)',
    code: 'UG',
    level: 'Bachelor Degree',
    description: 'Undergraduate degree programs',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Postgraduate (PG)',
    code: 'PG',
    level: 'Master Degree',
    description: 'Postgraduate master degree programs',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Vocational Courses',
    code: 'VOC',
    level: 'Certification / Vocational',
    description: 'Short-term practical skill & IT certifications',
    status: 'Active',
    branch: BRANCH,
  },
];

const COURSES = [
  // 1. Undergraduate (UG)
  {
    name: 'BBA',
    code: 'BBA',
    programType: 'Undergraduate (UG)',
    duration: '3 Years',
    description: 'Bachelor of Business Administration',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'BCA',
    code: 'BCA',
    programType: 'Undergraduate (UG)',
    duration: '3 Years',
    description: 'Bachelor of Computer Applications',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'B.Com',
    code: 'BCOM',
    programType: 'Undergraduate (UG)',
    duration: '3 Years',
    description: 'Bachelor of Commerce',
    status: 'Active',
    branch: BRANCH,
  },

  // 2. Postgraduate (PG)
  {
    name: 'MBA',
    code: 'MBA',
    programType: 'Postgraduate (PG)',
    duration: '2 Years',
    description: 'Master of Business Administration',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'MCA',
    code: 'MCA',
    programType: 'Postgraduate (PG)',
    duration: '2 Years',
    description: 'Master of Computer Applications',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'M.Com',
    code: 'MCOM',
    programType: 'Postgraduate (PG)',
    duration: '2 Years',
    description: 'Master of Commerce',
    status: 'Active',
    branch: BRANCH,
  },

  // 3. Vocational Courses
  {
    name: 'Computer Basics',
    code: 'VOC-01',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Fundamentals of computers and digital literacy',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Tally Essential Level 1',
    code: 'VOC-02',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Tally Prime basic accounting and bookkeeping',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Tally Essential Level 2',
    code: 'VOC-03',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Tally Prime intermediate inventory and accounting',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Tally Essential Level 3',
    code: 'VOC-04',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Advanced corporate financial management in Tally',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Tally Comprehensive',
    code: 'VOC-05',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: 'End-to-end accounting, taxation and payroll in Tally',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Tally Comprehensive with GST Simulation',
    code: 'VOC-06',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: 'Comprehensive Tally with real-world GST simulation portal',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Tally Essential Level 3 with GST Simulation',
    code: 'VOC-07',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Advanced Tally Level 3 with hands-on GST return simulation',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'GST Using Tally Prime',
    code: 'VOC-08',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Goods & Services Tax compliance using Tally Prime',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'GST Simulation',
    code: 'VOC-09',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Hands-on practical simulation of GST filings & returns',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'GST Using Tally Prime with GST Simulation',
    code: 'VOC-10',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Integrated Tally Prime and live GST simulation workshop',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'C Programming',
    code: 'VOC-11',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Structured programming fundamentals in C',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'C++',
    code: 'VOC-12',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Object-Oriented Programming and algorithms in C++',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Data Structure Using C',
    code: 'VOC-13',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Arrays, Stacks, Queues, Trees, and Graphs in C',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Core Java',
    code: 'VOC-14',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Java OOPs, Collections, Multithreading, and Exception Handling',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Advanced Java',
    code: 'VOC-15',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'J2EE, Servlets, JSP, JDBC, and Spring basics',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Web Designing and Specialization',
    code: 'VOC-16',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'HTML5, CSS3, JavaScript, Responsive UI, and Tailwind',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Python',
    code: 'VOC-17',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Python core programming, data structures, and automation',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Nudi, English Typing',
    code: 'VOC-18',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Kannada Nudi & English touch typing professional speed course',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Advanced Excel',
    code: 'VOC-19',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'VLOOKUP, XLOOKUP, Pivot Tables, Macros, and Dashboards',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Spoken English',
    code: 'VOC-20',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Corporate communication, grammar, fluency, and presentation skills',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'DBMS and SQL',
    code: 'VOC-21',
    programType: 'Vocational Courses',
    duration: '3 Months',
    description: 'Relational databases, SQL queries, normalization, and optimization',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'AutoCAD (Civil, Mechanical, Electrical)',
    code: 'VOC-22',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: '2D drafting & 3D modeling across engineering disciplines',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'SolidWorks, Creo Catia, NX-CAD',
    code: 'VOC-23',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: 'Advanced parametric mechanical CAD and product design',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Revit',
    code: 'VOC-24',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: 'Building Information Modeling (BIM) architectural design',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: '3DS Max',
    code: 'VOC-25',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: '3D architectural visualization, texturing, and rendering',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Java Full Stack',
    code: 'VOC-26',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: 'Full stack web development: Java, Spring Boot, React, and SQL',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Data Analytics',
    code: 'VOC-27',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: 'Data analytics with Python, Pandas, PowerBI, and SQL',
    status: 'Active',
    branch: BRANCH,
  },
  {
    name: 'Python Full Stack',
    code: 'VOC-28',
    programType: 'Vocational Courses',
    duration: '6 Months',
    description: 'Full stack development with Python, Django, FastAPI, and React',
    status: 'Active',
    branch: BRANCH,
  },
];

const SPECIALIZATIONS = [
  // BBA (5)
  { course: 'BBA', name: 'Finance', code: 'BBA-FIN', status: 'Active', branch: BRANCH },
  { course: 'BBA', name: 'Marketing', code: 'BBA-MKT', status: 'Active', branch: BRANCH },
  { course: 'BBA', name: 'Human Resource Management', code: 'BBA-HRM', status: 'Active', branch: BRANCH },
  { course: 'BBA', name: 'Digital Marketing', code: 'BBA-DM', status: 'Active', branch: BRANCH },
  { course: 'BBA', name: 'Data Science and Artificial Intelligence', code: 'BBA-DSAI', status: 'Active', branch: BRANCH },

  // BCA (5)
  { course: 'BCA', name: 'Computer Science and Information Technology', code: 'BCA-CSIT', status: 'Active', branch: BRANCH },
  { course: 'BCA', name: 'Data Science and Artificial Intelligence', code: 'BCA-DSAI', status: 'Active', branch: BRANCH },
  { course: 'BCA', name: 'Cloud and DevOps', code: 'BCA-CLD', status: 'Active', branch: BRANCH },
  { course: 'BCA', name: 'Cyber Security and Artificial Intelligence', code: 'BCA-CSAI', status: 'Active', branch: BRANCH },
  { course: 'BCA', name: 'Artificial Intelligence and Machine Learning', code: 'BCA-AIML', status: 'Active', branch: BRANCH },

  // B.Com (3)
  { course: 'B.Com', name: 'AI for International Finance', code: 'BCOM-AIIF', status: 'Active', branch: BRANCH },
  { course: 'B.Com', name: 'Accounting and Finance', code: 'BCOM-AF', status: 'Active', branch: BRANCH },
  { course: 'B.Com', name: 'International Finance and Accounting (Accredited by ACCA, UK)', code: 'BCOM-IFA', status: 'Active', branch: BRANCH },

  // MBA (19)
  { course: 'MBA', name: 'Human Resource Management', code: 'MBA-HRM', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Finance', code: 'MBA-FIN', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Marketing', code: 'MBA-MKT', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'General Management', code: 'MBA-GM', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Finance and Marketing', code: 'MBA-FM', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Human Resource Management and Finance', code: 'MBA-HRMF', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Marketing and Human Resource Management', code: 'MBA-MHRM', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Marketing and Business Analytics', code: 'MBA-MBA', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Finance and Business Analytics', code: 'MBA-FBA', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Human Resource and Business Analytics', code: 'MBA-HRBA', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Supply Chain, Production and Operations Management', code: 'MBA-SCPOM', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Business Intelligence and Analytics', code: 'MBA-BIA', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'AI for International Finance', code: 'MBA-AIIF', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'International Finance (Accredited by ACCA, UK)', code: 'MBA-IF', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Data Science and Artificial Intelligence', code: 'MBA-DSAI', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'Digital Marketing and e-Commerce', code: 'MBA-DMEC', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'AI for Finance', code: 'MBA-AIF', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'AI for Marketing', code: 'MBA-AIM', status: 'Active', branch: BRANCH },
  { course: 'MBA', name: 'AI for Human Resources', code: 'MBA-AIHR', status: 'Active', branch: BRANCH },

  // MCA (8)
  { course: 'MCA', name: 'Computer Science and Information Technology', code: 'MCA-CSIT', status: 'Active', branch: BRANCH },
  { course: 'MCA', name: 'FinTech and Artificial Intelligence', code: 'MCA-FTAI', status: 'Active', branch: BRANCH },
  { course: 'MCA', name: 'Cyber Security and Artificial Intelligence', code: 'MCA-CSAI', status: 'Active', branch: BRANCH },
  { course: 'MCA', name: 'Data Science and Artificial Intelligence', code: 'MCA-DSAI', status: 'Active', branch: BRANCH },
  { course: 'MCA', name: 'Generative and Agentic AI', code: 'MCA-GAI', status: 'Active', branch: BRANCH },
  { course: 'MCA', name: 'Cloud and DevOps', code: 'MCA-CLD', status: 'Active', branch: BRANCH },
  { course: 'MCA', name: 'Full Stack Development', code: 'MCA-FSD', status: 'Active', branch: BRANCH },
  { course: 'MCA', name: 'Artificial Intelligence and Machine Learning', code: 'MCA-AIML', status: 'Active', branch: BRANCH },

  // M.Com (3)
  { course: 'M.Com', name: 'Accounting and Finance', code: 'MCOM-AF', status: 'Active', branch: BRANCH },
  { course: 'M.Com', name: 'AI for International Finance', code: 'MCOM-AIIF', status: 'Active', branch: BRANCH },
  { course: 'M.Com', name: 'International Finance (Accredited by ACCA, UK)', code: 'MCOM-IF', status: 'Active', branch: BRANCH },
];

async function seed() {
  console.log('--- PURGING OLD MASTER RECORDS ---');
  const deleted = await prisma.masterRecord.deleteMany({
    where: {
      category: {
        in: ['program-types', 'courses', 'specializations', 'academic-years', 'batches', 'fee-structures', 'departments'],
      },
    },
  });
  console.log(`Deleted ${deleted.count} old master records.`);

  console.log('--- SEEDING PROGRAM TYPES ---');
  for (const pt of PROGRAM_TYPES) {
    await prisma.masterRecord.create({
      data: {
        category: 'program-types',
        name: pt.name,
        code: pt.code,
        branch: pt.branch,
        status: pt.status,
        payload: pt,
      },
    });
  }
  console.log(`Seeded ${PROGRAM_TYPES.length} Program Types.`);

  console.log('--- SEEDING COURSES ---');
  for (const c of COURSES) {
    await prisma.masterRecord.create({
      data: {
        category: 'courses',
        name: c.name,
        code: c.code,
        branch: c.branch,
        status: c.status,
        payload: c,
      },
    });
  }
  console.log(`Seeded ${COURSES.length} Courses.`);

  console.log('--- SEEDING SPECIALIZATIONS ---');
  for (const s of SPECIALIZATIONS) {
    await prisma.masterRecord.create({
      data: {
        category: 'specializations',
        name: s.name,
        code: s.code,
        branch: s.branch,
        status: s.status,
        payload: s,
      },
    });
  }
  console.log(`Seeded ${SPECIALIZATIONS.length} Specializations.`);

  console.log('--- ACADEMIC YEARS, BATCHES, AND FEES: CLEARED (No mock data) ---');
  console.log('--- SEED COMPLETE FOR V-TECH SOLUTIONS BRANCH ---');
}

seed()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

