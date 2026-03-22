import { config } from 'dotenv';
config(); // Load environment variables

import { connectDb } from '../helper/db.js';
import { Company } from '../models/company.js';

async function checkCompanies() {
  try {
    await connectDb();
    console.log('Connected to database');

    const count = await Company.countDocuments();
    console.log(`Total companies in database: ${count}`);

    if (count === 0) {
      console.log('No companies found. Creating a sample company...');

      const sampleCompany = new Company({
        companyName: 'TechCorp Solutions',
        description: 'Leading technology solutions provider',
        website: 'https://techcorp.com',
        industry: 'IT/Software',
        jobDetails: {
          jobRole: 'Software Engineer',
          jobDescription: 'Develop and maintain software applications',
          jobType: 'Full-Time',
          workMode: 'Hybrid',
          locations: ['Mumbai', 'Bangalore']
        },
        packageDetails: {
          ctc: 1200000,
          baseSalary: 1000000,
          bond: {
            hasBond: false
          }
        },
        eligibilityCriteria: {
          minimumCGPA: 7.0,
          allowedBacklogs: 0,
          branches: ['Computer Science', 'Information Technology'],
          graduationYear: [2024, 2025]
        },
        timeline: {
          registrationStartDate: new Date(),
          registrationEndDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          driveDate: new Date(Date.now() + 45 * 24 * 60 * 60 * 1000) // 45 days from now
        },
        status: 'Active',
        contactPerson: {
          name: 'John Doe',
          email: 'hr@techcorp.com',
          phone: '+91-9876543210'
        }
      });

      await sampleCompany.save();
      console.log('Sample company created with ID:', sampleCompany._id);
    } else {
      const companies = await Company.find({}, 'companyName _id status');
      console.log('Existing companies:');
      companies.forEach(company => {
        console.log(`- ${company.companyName} (${company._id}) - ${company.status}`);
      });
    }

    process.exit(0);
  } catch (error) {
    console.error('Error:', error);
    process.exit(1);
  }
}

checkCompanies();