import { NextResponse } from 'next/server';
import { connectDb } from '../../../helper/db';
import { Company } from '../../../models/company';
import jwt from 'jsonwebtoken';

/**
 * POST: Create a new company posting/opportunity
 * @route POST /api/Company
 * @access Private (Admin only)
 */
export async function POST(request) {
  try {
    // Verify admin authentication
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        {
          message: 'Unauthorized',
          error: 'No token provided'
        },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Verify and decode token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json(
        {
          message: 'Invalid token',
          error: 'Token verification failed'
        },
        { status: 401 }
      );
    }

    // Check if user is admin
    if (decoded.userType !== 'admin') {
      return NextResponse.json(
        {
          message: 'Forbidden',
          error: 'Only admins can post company opportunities'
        },
        { status: 403 }
      );
    }

    // Connect to database
    await connectDb();

    // Parse request body
    const body = await request.json();

    // Validate required fields
    const requiredFields = [
      'companyName',
      'description',
      'industry',
      'jobDetails.jobRole',
      'jobDetails.jobDescription',
      'packageDetails.ctc',
      'eligibilityCriteria.minimumCGPA',
      'timeline.registrationStartDate',
      'timeline.registrationEndDate'
    ];

    for (const field of requiredFields) {
      const keys = field.split('.');
      let value = body;
      
      for (const key of keys) {
        value = value?.[key];
      }
      
      if (value === undefined || value === null || value === '') {
        return NextResponse.json(
          {
            message: 'Validation error',
            error: `Missing required field: ${field}`
          },
          { status: 400 }
        );
      }
    }

    // Parse date strings as local-time values to avoid timezone mismatches
    const parseLocalDate = (dateString) => {
      if (!dateString) return new Date(dateString);
      return new Date(dateString.includes('T') ? dateString : `${dateString}T00:00`);
    };

    const registrationStart = parseLocalDate(body.timeline.registrationStartDate);
    const registrationEnd = parseLocalDate(body.timeline.registrationEndDate);

    if (isNaN(registrationStart.getTime()) || isNaN(registrationEnd.getTime())) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'Invalid registration dates provided'
        },
        { status: 400 }
      );
    }

    if (registrationStart >= registrationEnd) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'Registration end date must be after start date'
        },
        { status: 400 }
      );
    }

    // Validate CGPA
    if (body.eligibilityCriteria.minimumCGPA < 0 || body.eligibilityCriteria.minimumCGPA > 10) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'Minimum CGPA must be between 0 and 10'
        },
        { status: 400 }
      );
    }

    // Validate CTC
    if (body.packageDetails.ctc < 0) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'CTC must be a positive number'
        },
        { status: 400 }
      );
    }

    // Check if company opportunity already exists
    const existingCompany = await Company.findOne({
      companyName: body.companyName.trim(),
      'timeline.registrationEndDate': {
        $gte: new Date() // Only check active postings
      }
    });

    if (existingCompany) {
      return NextResponse.json(
        {
          message: 'Company already exists',
          error: `A posting for ${body.companyName} is already active`
        },
        { status: 409 }
      );
    }

    // Create new company posting
    const newCompany = new Company({
      companyName: body.companyName.trim(),
      description: body.description,
      website: body.website || '',
      industry: body.industry,
      jobDetails: {
        jobRole: body.jobDetails.jobRole,
        jobDescription: body.jobDetails.jobDescription,
        jobType: body.jobDetails.jobType || 'Full-Time',
        workMode: body.jobDetails.workMode || 'On-site',
        locations: body.jobDetails.locations || []
      },
      packageDetails: {
        ctc: body.packageDetails.ctc,
        baseSalary: body.packageDetails.baseSalary || null,
        stipend: body.packageDetails.stipend || null,
        bond: body.packageDetails.bond || {
          hasBond: false,
          duration: null,
          amount: null
        }
      },
      eligibilityCriteria: {
        courses: body.eligibilityCriteria.courses || [],
        branches: body.eligibilityCriteria.branches || [],
        minimumCGPA: body.eligibilityCriteria.minimumCGPA,
        allowedBacklogs: body.eligibilityCriteria.allowedBacklogs || 0,
        graduationYear: body.eligibilityCriteria.graduationYear || [],
        gapYearAllowed: body.eligibilityCriteria.gapYearAllowed || false
      },
      selectionProcess: {
        rounds: body.selectionProcess?.rounds || [],
        requiredDocuments: body.selectionProcess?.requiredDocuments || []
      },
      timeline: {
        postingDate: new Date(),
        registrationStartDate: registrationStart,
        registrationEndDate: registrationEnd,
        driveDate: body.timeline.driveDate ? new Date(body.timeline.driveDate) : null
      },
      status: body.status || 'Active',
      contactPerson: body.contactPerson || {
        name: '',
        email: '',
        phone: ''
      },
      postedBy: decoded.userId
    });

    await newCompany.save();

    return NextResponse.json(
      {
        message: 'Company opportunity posted successfully',
        data: {
          id: newCompany._id,
          companyName: newCompany.companyName,
          jobRole: newCompany.jobDetails.jobRole,
          ctc: newCompany.packageDetails.ctc,
          status: newCompany.status,
          registrationEndDate: newCompany.timeline.registrationEndDate
        }
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error posting company:', error);
    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message || 'Failed to post company opportunity'
      },
      { status: 500 }
    );
  }
}

/**
 * GET: Retrieve company postings
 * @route GET /api/Company
 * @query status - Filter by status (Active, Closed, Completed, Cancelled)
 * @query industry - Filter by industry
 * @query page - Page number (default: 1)
 * @access Public
 */
export async function GET(request) {
  try {
    await connectDb();

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status') || 'all'; // Changed default to 'all'
    const industry = searchParams.get('industry');
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = 10;
    const skip = (page - 1) * limit;

    // Build filter
    const filter = {};
    if (status && status !== 'all') {
      filter.status = status;
    }
    
    if (industry && industry !== 'all') {
      filter.industry = industry;
    }

    // Get total count
    const total = await Company.countDocuments(filter);

    // Get companies with pagination
    const companies = await Company.find(filter)
      .select('companyName description jobDetails packageDetails eligibilityCriteria timeline status appliedStudents')
      .sort({ 'timeline.registrationEndDate': -1 })
      .skip(skip)
      .limit(limit)
      .exec();

    if (!companies || companies.length === 0) {
      return NextResponse.json(
        {
          message: 'No companies found',
          data: [],
          pagination: {
            total: 0,
            page,
            pages: 0,
            limit
          }
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        message: 'Companies retrieved successfully',
        data: companies,
        pagination: {
          total,
          page,
          pages: Math.ceil(total / limit),
          limit
        }
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error fetching companies:', error);
    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message || 'Failed to fetch companies'
      },
      { status: 500 }
    );
  }
}

/**
 * PUT: Update company posting
 * @route PUT /api/Company/[companyId]
 * @access Private (Admin only)
 */
export async function PUT(request) {
  try {
    // Verify admin authentication
    const authHeader = request.headers.get('authorization');
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        {
          message: 'Unauthorized',
          error: 'No token provided'
        },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Verify and decode token
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      return NextResponse.json(
        {
          message: 'Invalid token',
          error: 'Token verification failed'
        },
        { status: 401 }
      );
    }

    // Check if user is admin
    if (decoded.userType !== 'admin') {
      return NextResponse.json(
        {
          message: 'Forbidden',
          error: 'Only admins can update company opportunities'
        },
        { status: 403 }
      );
    }

    await connectDb();

    const body = await request.json();
    const { companyId } = body;

    if (!companyId) {
      return NextResponse.json(
        {
          message: 'Validation error',
          error: 'Company ID is required'
        },
        { status: 400 }
      );
    }

    // Find and update company
    const updatedCompany = await Company.findByIdAndUpdate(
      companyId,
      { $set: body },
      { new: true, runValidators: true }
    );

    if (!updatedCompany) {
      return NextResponse.json(
        {
          message: 'Company not found',
          error: 'No company posting exists with this ID'
        },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: 'Company opportunity updated successfully',
        data: updatedCompany
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error updating company:', error);
    return NextResponse.json(
      {
        message: 'Server error',
        error: error.message || 'Failed to update company'
      },
      { status: 500 }
    );
  }
}
