import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding V-Tech Academic Masters (Courses & Specializations)...');

  // 1. Departments
  const departmentsData = [
    {
      name: 'Management Studies',
      code: 'MGMT',
      head: 'Department Head',
      description: 'Department of Management Studies (MBA, BBA)',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'Computer Applications',
      code: 'CA',
      head: 'Department Head',
      description: 'Department of Computer Applications (MCA, BCA)',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'Commerce & Finance',
      code: 'COMM',
      head: 'Department Head',
      description: 'Department of Commerce & International Finance (B.Com, M.Com)',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'Vocational & IT Certifications',
      code: 'VOC',
      head: 'Technical Director',
      description: 'Professional Certification Programs & Vocational Courses offered by V Tech Solutions',
      branch: 'All Branches',
      status: 'Active',
    },
  ];

  for (const dept of departmentsData) {
    await prisma.masterRecord.create({
      data: {
        category: 'departments',
        name: dept.name,
        code: dept.code,
        branch: dept.branch,
        status: dept.status,
        payload: dept,
      },
    });
  }
  console.log(`Created ${departmentsData.length} departments.`);

  // 2. Degree Courses
  const degreeCourses = [
    {
      name: 'MBA',
      code: 'MBA',
      department: 'Management Studies',
      duration: '2 Years',
      description: 'Master of Business Administration',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'MCA',
      code: 'MCA',
      department: 'Computer Applications',
      duration: '2 Years',
      description: 'Master of Computer Applications',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'B.Com',
      code: 'BCOM',
      department: 'Commerce & Finance',
      duration: '3 Years',
      description: 'Bachelor of Commerce',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'M.Com',
      code: 'MCOM',
      department: 'Commerce & Finance',
      duration: '2 Years',
      description: 'Master of Commerce',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'BBA',
      code: 'BBA',
      department: 'Management Studies',
      duration: '3 Years',
      description: 'Bachelor of Business Administration',
      branch: 'All Branches',
      status: 'Active',
    },
    {
      name: 'BCA',
      code: 'BCA',
      department: 'Computer Applications',
      duration: '3 Years',
      description: 'Bachelor of Computer Applications',
      branch: 'All Branches',
      status: 'Active',
    },
  ];

  // 3. Vocational & Professional Certification Programs (28)
  const vocationalCourses = [
    { name: 'Computer Basics', code: 'VTC-CB', duration: '3 Months', description: 'Fundamental computer operations, OS & office tools' },
    { name: 'Tally Essential Level 1', code: 'VTC-TEL1', duration: '1 Month', description: 'Basics of accounting & recording day-to-day transactions' },
    { name: 'Tally Essential Level 2', code: 'VTC-TEL2', duration: '1 Month', description: 'Accounts receivable, payable & order processing' },
    { name: 'Tally Essential Level 3', code: 'VTC-TEL3', duration: '1 Month', description: 'Advanced inventory management & financial analysis' },
    { name: 'Tally Comprehensive', code: 'VTC-TC', duration: '3 Months', description: 'Complete end-to-end accounting & business management in Tally' },
    { name: 'Tally Comprehensive with GST Simulation', code: 'VTC-TCGS', duration: '3 Months', description: 'Comprehensive Tally Prime with hands-on GST simulation' },
    { name: 'Tally Essential Level 3 with GST Simulation', code: 'VTC-TEL3GS', duration: '2 Months', description: 'Advanced inventory, banking, and practical GST portal simulation' },
    { name: 'GST Using Tally Prime', code: 'VTC-GSTTP', duration: '1 Month', description: 'GST compliance, invoicing, tax computation & return filing' },
    { name: 'GST Simulation', code: 'VTC-GSTS', duration: '1 Month', description: 'Hands-on practical portal simulation for GST return filing' },
    { name: 'GST Using Tally Prime with GST Simulation', code: 'VTC-GSTTPGS', duration: '2 Months', description: 'Applied GST accounting in Tally Prime paired with portal simulation' },
    { name: 'C Programming', code: 'VTC-CP', duration: '2 Months', description: 'Procedural programming fundamentals, pointers & memory management' },
    { name: 'C++', code: 'VTC-CPP', duration: '2 Months', description: 'Object-oriented programming, STL, templates & inheritance' },
    { name: 'Data Structure Using C', code: 'VTC-DSC', duration: '2 Months', description: 'Linked lists, stacks, queues, trees, graphs & algorithmic complexity' },
    { name: 'Core Java', code: 'VTC-CJ', duration: '3 Months', description: 'Java syntax, OOP concepts, collections framework & exception handling' },
    { name: 'Advanced Java', code: 'VTC-AJ', duration: '3 Months', description: 'JDBC, Servlets, JSP, Hibernate & Spring fundamentals' },
    { name: 'Web Designing and Specialization', code: 'VTC-WDS', duration: '3 Months', description: 'HTML5, CSS3, JavaScript, responsive design, UI frameworks' },
    { name: 'Python', code: 'VTC-PY', duration: '3 Months', description: 'Core Python, scripting, data handling & OOP' },
    { name: 'Nudi, English Typing', code: 'VTC-NET', duration: '2 Months', description: 'Kannada Nudi font keyboarding & professional English touch typing' },
    { name: 'Advanced Excel', code: 'VTC-AE', duration: '1 Month', description: 'VLOOKUP, XLOOKUP, PivotTables, dashboarding & macros' },
    { name: 'Spoken English', code: 'VTC-SE', duration: '2 Months', description: 'Fluency, corporate communication, grammar & interview prep' },
    { name: 'DBMS and SQL', code: 'VTC-DSQL', duration: '2 Months', description: 'Relational database modeling, complex queries, joins & indexing' },
    { name: 'AutoCAD (Civil, Mechanical, Electrical)', code: 'VTC-ACAD', duration: '3 Months', description: '2D drafting, 3D modeling, isometric views & schematic plans' },
    { name: 'SolidWorks, Creo Catia, NX-CAD', code: 'VTC-CADCAM', duration: '3 Months', description: 'Parametric 3D solid modeling, sheet metal & assembly design' },
    { name: 'Revit', code: 'VTC-RVT', duration: '2 Months', description: 'BIM modeling, structural components & architectural drafting' },
    { name: '3DS Max', code: 'VTC-3DS', duration: '2 Months', description: '3D architectural visualization, realistic materials & rendering' },
    { name: 'Java Full Stack', code: 'VTC-JFS', duration: '6 Months', description: 'Full stack development: Spring Boot, React, PostgreSQL & DevOps' },
    { name: 'Data Analytics', code: 'VTC-DA', duration: '4 Months', description: 'Python, SQL, Power BI, Excel & exploratory data analysis' },
    { name: 'Python Full Stack', code: 'VTC-PFS', duration: '6 Months', description: 'Full stack development: Django/FastAPI, React, SQL & deployment' },
  ].map((c) => ({
    ...c,
    department: 'Vocational & IT Certifications',
    branch: 'All Branches',
    status: 'Active',
  }));

  const allCourses = [...degreeCourses, ...vocationalCourses];

  for (const course of allCourses) {
    await prisma.masterRecord.create({
      data: {
        category: 'courses',
        name: course.name,
        code: course.code,
        branch: course.branch,
        status: course.status,
        payload: course,
      },
    });
  }
  console.log(`Created ${allCourses.length} courses (${degreeCourses.length} degree + ${vocationalCourses.length} vocational).`);

  // 4. Specializations
  const specializationsData = [
    // MBA (19)
    { name: 'Human Resource Management', code: 'MBA-HRM', course: 'MBA' },
    { name: 'Finance', code: 'MBA-FIN', course: 'MBA' },
    { name: 'Marketing', code: 'MBA-MKT', course: 'MBA' },
    { name: 'General Management', code: 'MBA-GM', course: 'MBA' },
    { name: 'Finance and Marketing', code: 'MBA-FM', course: 'MBA' },
    { name: 'Human Resource Management and Finance', code: 'MBA-HRF', course: 'MBA' },
    { name: 'Marketing and Human Resource Management', code: 'MBA-MHR', course: 'MBA' },
    { name: 'Marketing and Business Analytics', code: 'MBA-MBA', course: 'MBA' },
    { name: 'Finance and Business Analytics', code: 'MBA-FBA', course: 'MBA' },
    { name: 'Human Resource and Business Analytics', code: 'MBA-HRBA', course: 'MBA' },
    { name: 'Supply Chain, Production and Operations Management', code: 'MBA-SCPOM', course: 'MBA' },
    { name: 'Business Intelligence and Analytics', code: 'MBA-BIA', course: 'MBA' },
    { name: 'AI for International Finance', code: 'MBA-AIIF', course: 'MBA' },
    { name: 'International Finance (Accredited by ACCA, UK)', code: 'MBA-IF-ACCA', course: 'MBA' },
    { name: 'Data Science and Artificial Intelligence', code: 'MBA-DSAI', course: 'MBA' },
    { name: 'Digital Marketing and e-Commerce', code: 'MBA-DMEC', course: 'MBA' },
    { name: 'AI for Finance', code: 'MBA-AIF', course: 'MBA' },
    { name: 'AI for Marketing', code: 'MBA-AIM', course: 'MBA' },
    { name: 'AI for Human Resources', code: 'MBA-AIHR', course: 'MBA' },

    // MCA (8)
    { name: 'Computer Science and Information Technology', code: 'MCA-CSIT', course: 'MCA' },
    { name: 'FinTech and Artificial Intelligence', code: 'MCA-FTAI', course: 'MCA' },
    { name: 'Cyber Security and Artificial Intelligence', code: 'MCA-CSAI', course: 'MCA' },
    { name: 'Data Science and Artificial Intelligence', code: 'MCA-DSAI', course: 'MCA' },
    { name: 'Generative and Agentic AI', code: 'MCA-GAAI', course: 'MCA' },
    { name: 'Cloud and DevOps', code: 'MCA-CDO', course: 'MCA' },
    { name: 'Full Stack Development', code: 'MCA-FSD', course: 'MCA' },
    { name: 'Artificial Intelligence and Machine Learning', code: 'MCA-AIML', course: 'MCA' },

    // B.Com (3)
    { name: 'AI for International Finance', code: 'BCOM-AIIF', course: 'B.Com' },
    { name: 'Accounting and Finance', code: 'BCOM-AF', course: 'B.Com' },
    { name: 'International Finance and Accounting (Accredited by ACCA, UK)', code: 'BCOM-IFA-ACCA', course: 'B.Com' },

    // M.Com (3)
    { name: 'Accounting and Finance', code: 'MCOM-AF', course: 'M.Com' },
    { name: 'AI for International Finance', code: 'MCOM-AIIF', course: 'M.Com' },
    { name: 'International Finance (Accredited by ACCA, UK)', code: 'MCOM-IF-ACCA', course: 'M.Com' },

    // BBA (5)
    { name: 'Finance', code: 'BBA-FIN', course: 'BBA' },
    { name: 'Marketing', code: 'BBA-MKT', course: 'BBA' },
    { name: 'Human Resource Management', code: 'BBA-HRM', course: 'BBA' },
    { name: 'Digital Marketing', code: 'BBA-DM', course: 'BBA' },
    { name: 'Data Science and Artificial Intelligence', code: 'BBA-DSAI', course: 'BBA' },

    // BCA (5)
    { name: 'Computer Science and Information Technology', code: 'BCA-CSIT', course: 'BCA' },
    { name: 'Data Science and Artificial Intelligence', code: 'BCA-DSAI', course: 'BCA' },
    { name: 'Cloud and DevOps', code: 'BCA-CDO', course: 'BCA' },
    { name: 'Cyber Security and Artificial Intelligence', code: 'BCA-CSAI', course: 'BCA' },
    { name: 'Artificial Intelligence and Machine Learning', code: 'BCA-AIML', course: 'BCA' },
  ].map((s) => ({
    ...s,
    branch: 'All Branches',
    status: 'Active',
    description: `${s.name} specialization for ${s.course}`,
  }));

  for (const spec of specializationsData) {
    await prisma.masterRecord.create({
      data: {
        category: 'specializations',
        name: spec.name,
        code: spec.code,
        branch: spec.branch,
        status: spec.status,
        payload: spec,
      },
    });
  }
  console.log(`Created ${specializationsData.length} specializations.`);

  console.log('Seeding successfully completed!');
}

main()
  .catch((e) => {
    console.error('Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
