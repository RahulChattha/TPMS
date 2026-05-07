import { NextResponse } from 'next/server';
import { connectDb } from '../../../../helper/db';
import { Company } from '../../../../models/company';
import { Student } from '../../../../models/student';
import jwt from 'jsonwebtoken';

export async function POST(request) {
  try {
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json({ message: 'Unauthorized', error: 'No token provided' }, { status: 401 });
    }

    const token = authHeader.substring(7);
    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (error) {
      return NextResponse.json({ message: 'Invalid token', error: 'Token verification failed' }, { status: 401 });
    }

    if (decoded.userType !== 'student') {
      return NextResponse.json({ message: 'Forbidden', error: 'Only students can apply' }, { status: 403 });
    }

    await connectDb();

    const body = await request.json();
    const { companyId, studentId } = body;

    if (!companyId) {
      return NextResponse.json({ message: 'Validation error', error: 'companyId is required' }, { status: 400 });
    }

    if (studentId && studentId !== decoded.userId) {
      return NextResponse.json({ message: 'Forbidden', error: 'Student ID does not match token' }, { status: 403 });
    }

    const student = await Student.findById(decoded.userId);
    if (!student) {
      return NextResponse.json({ message: 'Student not found', error: 'Invalid student' }, { status: 404 });
    }

    const company = await Company.findById(companyId);
    if (!company) {
      return NextResponse.json({ message: 'Company not found', error: 'Invalid companyId' }, { status: 404 });
    }

    const now = new Date();
    const registrationStart = new Date(company.timeline.registrationStartDate);
    const registrationEnd = new Date(company.timeline.registrationEndDate);
    if (!(company.status === 'Active' && now >= registrationStart && now <= registrationEnd)) {
      return NextResponse.json({ message: 'Registration closed', error: 'Application window is not open' }, { status: 400 });
    }

    const alreadyApplied = company.appliedStudents.some(
      (application) => application.studentId?.toString() === student._id.toString()
    );
    if (alreadyApplied) {
      return NextResponse.json({ message: 'Already applied', error: 'You have already applied to this company' }, { status: 409 });
    }

    // Add application to company and student records
    company.appliedStudents.push({ studentId: student._id, appliedAt: new Date() });
    student.placementInfo.appliedCompanies.push({ companyId: company._id, appliedAt: new Date(), status: 'Applied' });

    await company.save();
    await student.save();

    return NextResponse.json({ message: 'Application submitted successfully', data: { companyId, studentId: student._id } }, { status: 200 });
  } catch (error) {
    console.error('Apply error:', error);
    return NextResponse.json(
      { message: 'Server error', error: error.message || 'Unable to submit application' },
      { status: 500 }
    );
  }
}
