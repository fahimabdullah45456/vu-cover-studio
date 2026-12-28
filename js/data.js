/* Varendra University — departments, courses and templates */
window.VUDATA = (function () {
  const LEGACY_CSE = [

        ["CSE 1101", "Computer Programming Lab"],
        ["CSE 1103", "Structured Programming Lab"],
        ["MAT 1101", "Calculus and Linear Algebra I"],
        ["CSE 1201", "Discrete Mathematics"],
        ["CSE 1203", "Object Oriented Programming Lab"],
        ["CSE 1205", "Digital Logic Design Lab"],
        ["CSE 2101", "Data Structures Lab"],
        ["CSE 2103", "Algorithms Lab"],
        ["CSE 2105", "Computer Organization and Architecture"],
        ["CSE 2201", "Numerical Methods Lab"],
        ["CSE 2203", "Microprocessor and Interfacing Lab"],
        ["CSE 2205", "Operating Systems Lab"],
        ["CSE 3101", "Computer Networks Lab"],
        ["CSE 3103", "Database Design and Management Lab"],
        ["CSE 3104", "Database Management System Lab"],
        ["CSE 3202", "Software Engineering Lab"],
        ["CSE 3204", "Web Engineering Lab"],
        ["CSE 4101", "Artificial Intelligence Lab"],
        ["CSE 4103", "Machine Learning Lab"],
        ["CSE 4201", "Computer Graphics and Image Processing Lab"],
        ["CSE 4203", "Cyber Security Lab"],
        ["CSE 4205", "Data Science and Big Data Lab"]
      
  ];
  const DEPTS = {
    CSE: {
      name: "Department of Computer Science and Engineering",
      courses: [
        ["CSE 1101", "Structured Programming Language"],
        ["CSE 1102", "Structured Programming Language Lab"],
        ["EEE 1131", "Basic Electrical Circuits"],
        ["EEE 1132", "Basic Electrical Circuits Lab"],
        ["MAT 1141", "Differential and Integral Calculus"],
        ["PHY 1151", "Basic Physics"],
        ["PHY 1152", "Basic Physics Lab"],
        ["ENG 0002", "English Fundamentals"],
        ["CSE 1201", "Object Oriented Programming"],
        ["CSE 1202", "Object Oriented Programming Lab"],
        ["CSE 1203", "Discrete Mathematics"],
        ["EEE 1231", "Electronic Devices and Circuits"],
        ["EEE 1232", "Electronic Devices and Circuits Lab"],
        ["MAT 1241", "Coordinate Geometry and Vector Analysis"],
        ["CHE 1261", "Chemistry"],
        ["CHE 1262", "Chemistry Lab"],
        ["CSE 2101", "Object Oriented Design and Design Patterns"],
        ["CSE 2102", "Object Oriented Design and Design Patterns Lab"],
        ["CSE 2103", "Data Structures"],
        ["CSE 2104", "Data Structures Lab"],
        ["CSE 2105", "Digital System Design"],
        ["CSE 2106", "Digital System Design Lab"],
        ["MAT 2141", "Differential Equations"],
        ["BAN 0001", "History of the Emergence of Bangladesh"],
        ["CSE 2201", "Software Engineering and System Analysis"],
        ["CSE 2203", "Computer Algorithms"],
        ["CSE 2204", "Computer Algorithms Lab"],
        ["CSE 2205", "Numerical Methods"],
        ["CSE 2206", "Numerical Methods Lab"],
        ["CSE 2207", "Computer Networks"],
        ["CSE 2208", "Computer Networks Lab"],
        ["MAT 2241", "Linear Algebra and Complex Variables"],
        ["CSE 3101", "Computer Graphics"],
        ["CSE 3102", "Computer Graphics Lab"],
        ["CSE 3103", "Database Management System"],
        ["CSE 3104", "Database Management System Lab"],
        ["CSE 3105", "Computer Architecture"],
        ["CSE 3106", "Computer Architecture Lab"],
        ["CSE 3107", "Communication Engineering"],
        ["MAT 3141", "Applied Statistics and Probability"],
        ["CSE 3201", "Theory of Computation and Compiler Design"],
        ["CSE 3203", "Operating System and System Programming"],
        ["CSE 3204", "Operating System and System Programming Lab"],
        ["CSE 3205", "Microprocessor and Assembly Language"],
        ["CSE 3206", "Microprocessor and Assembly Language Lab"],
        ["CSE 3207", "Digital Signal Processing"],
        ["CSE 3208", "Digital Signal Processing Lab"],
        ["CSE 3209", "E-commerce and Web Programming"],
        ["CSE 3210", "E-commerce and Web Programming Project Lab"],
        ["ECO 3271", "Engineering Economics"],
        ["CSE 4101", "Artificial Intelligence"],
        ["CSE 4102", "Artificial Intelligence Lab"],
        ["CSE 4103", "Digital Image Processing"],
        ["CSE 4104", "Digital Image Processing Lab"],
        ["CSE 4105", "Engineering Ethics and Environmental Protection"],
        ["ACC 4171", "Industrial Management and Accountancy"],
        ["CSE 4100", "Project or Thesis with Seminar Part I"],
        ["CSE 4120", "Industrial Attachment"],
        ["CSE 4122", "Technical Report Writing"],
        ["CSE 4107", "Microcontroller, Computer Peripherals and Interfacing"],
        ["CSE 4108", "Microcontroller, Computer Peripherals and Interfacing Lab"],
        ["CSE 4109", "Computer Vision and Pattern Recognition"],
        ["CSE 4110", "Computer Vision and Pattern Recognition Lab"],
        ["CSE 4111", "Mobile Apps and Game Development"],
        ["CSE 4112", "Mobile Apps and Game Development Lab"],
        ["CSE 4201", "Parallel Processing and Distributed System"],
        ["CSE 4202", "Parallel Processing and Distributed System Lab"],
        ["CSE 4203", "Cryptography and Network Security"],
        ["CSE 4204", "Cryptography and Network Security Lab"],
        ["CSE 4200", "Project or Thesis with Seminar Part II"],
        ["CSE 4205", "Robotics and Automation"],
        ["CSE 4206", "Robotics and Automation Lab"],
        ["CSE 4207", "Big Data Analysis"],
        ["CSE 4208", "Big Data Analysis Lab"],
        ["CSE 4209", "Cloud Computing and IOT"],
        ["CSE 4210", "Cloud Computing and IOT Lab"],
        ["CSE 4211", "Machine Learning"],
        ["CSE 4212", "Machine Learning Lab"]
      ]
    },
    EEE: {
      name: "Department of Electrical and Electronic Engineering",
      courses: [
        ["EEE 1102", "Electrical Circuits I Lab"],
        ["EEE 1110", "Programming Language Lab"],
        ["PHY 1106", "Physics I Lab"],
        ["CHEM 1108", "Chemistry Lab"],
        ["EEE 1202", "Electrical Circuits II Lab"],
        ["EEE 1204", "Electronics I Lab"],
        ["EEE 2104", "Digital Circuit Design Lab"],
        ["EEE 2106", "Electrical Machineries Lab"],
        ["EEE 2204", "Electronics II Lab"],
        ["EEE 2200", "Electrical Installations"],
        ["EEE 3106", "Power Systems Lab"],
        ["EEE 3110", "Microcontroller and Microprocessor Lab"],
        ["EEE 3208", "Communication Engineering Lab"],
        ["EEE 4106", "Control System I Lab"]
      ]
    },
    BBA: {
      name: "Faculty of Business Administration",
      courses: [
        ["BBA 1101", "Principles of Management"],
        ["BBA 1201", "Financial Accounting"],
        ["BBA 2101", "Marketing Management"],
        ["BBA 2103", "Business Statistics"],
        ["BBA 3101", "Human Resource Management"],
        ["BBA 3201", "Strategic Management"]
      ]
    },
    ENG: {
      name: "Department of English",
      courses: [
        ["ENG 1101", "English Reading and Writing"],
        ["ENG 1201", "Introduction to Literature"],
        ["ENG 2101", "Linguistics"],
        ["ENG 3101", "Applied Linguistics"]
      ]
    },
    LAW: {
      name: "Department of Law",
      courses: [
        ["LAW 1101", "Introduction to Law"],
        ["LAW 1201", "Constitutional Law"],
        ["LAW 2101", "Contract Law"],
        ["LAW 3101", "Criminal Law"]
      ]
    }
  };

  const TEMPLATES = [
    "Classic",
    "Banner",
    "Centered",
    "Ruled",
    "Dotted",
    "Table",
    "Elegant",
    "Compact",
    "Framed",
    "Minimal",
    "Scholar",
    "Executive",
    "Heritage",
    "Editorial",
    "Ledger",
    "Atlas"
  ];

  const SEMESTERS = ["1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th"];

  return { DEPTS, TEMPLATES, SEMESTERS, LEGACY_CSE };
})();
