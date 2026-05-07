// path => /dashboard/student/page.jsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function StudentDashboard() {
  const router = useRouter();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState([]);
  const [jobsLoading, setJobsLoading] = useState(false);

   // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedUserData = localStorage.getItem('userData');

    // Redirect to login if not authenticated
      
    if (!token || !storedUserData) {
      
      router.push('/login/student');
      return;
    }

    try {
      const parsedUserData = JSON.parse(storedUserData);
      setUserData(parsedUserData);
    } catch (error) {
      console.error('Error parsing user data:', error);
      router.push('/login/student');
    } finally {
      setLoading(false);
    }
  }, [router]);

  // Function to check if student is eligible for a job
  const checkEligibility = (company, student) => {
    // Check CGPA
    if (student.academicInfo.cgpa < company.eligibilityCriteria.minimumCGPA) {
      return false;
    }

    // Check branches (if specified - empty array means no branch restrictions)
    if (company.eligibilityCriteria.branches && company.eligibilityCriteria.branches.length > 0) {
      if (!company.eligibilityCriteria.branches.includes(student.academicInfo.branch)) {
        return false;
      }
    }

    // Check courses (if specified - empty array means no course restrictions)
    if (company.eligibilityCriteria.courses && company.eligibilityCriteria.courses.length > 0) {
      if (!company.eligibilityCriteria.courses.includes(student.academicInfo.course)) {
        return false;
      }
    }

    // Check graduation year (if specified - empty array means no year restrictions)
    if (company.eligibilityCriteria.graduationYear && company.eligibilityCriteria.graduationYear.length > 0) {
      if (!company.eligibilityCriteria.graduationYear.includes(student.academicInfo.expectedGraduationYear)) {
        return false;
      }
    }

    // Check backlogs (assuming backlogs field exists, default to 0 if not)
    const studentBacklogs = student.academicInfo.backlogs || 0;
    if (studentBacklogs > company.eligibilityCriteria.allowedBacklogs) {
      return false;
    }

    // Check gap year (assuming no gap year if admission year + 4 >= expected graduation year)
    const expectedDuration = 4; // Assuming 4-year course
    const hasGapYear = student.academicInfo.expectedGraduationYear > (student.academicInfo.yearOfAdmission + expectedDuration);
    if (hasGapYear && !company.eligibilityCriteria.gapYearAllowed) {
      return false;
    }

    // Check if registration is still open
    const now = new Date();
    const registrationOpen = now >= new Date(company.timeline.registrationStartDate) && 
                           now <= new Date(company.timeline.registrationEndDate) &&
                           company.status === 'Active';
    if (!registrationOpen) {
      return false;
    }

    return true;
  };

  // Fetch eligible jobs
  const fetchJobs = async () => {
    if (!userData) return;

    setJobsLoading(true);
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/Company?status=Active', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      if (response.ok) {
        const data = await response.json();
        // Filter jobs based on eligibility
        const eligibleJobs = data.data.filter(company => checkEligibility(company, userData));
        setJobs(eligibleJobs);
      } else {
        console.error('Failed to fetch jobs');
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setJobsLoading(false);
    }
  };

  // Fetch jobs when userData is available
  useEffect(() => {
    if (userData) {
      fetchJobs();
    }
  }, [userData]);

  const handleLogout = () => {
    localStorage.removeItem('authToken');
    localStorage.removeItem('userData');
    router.push('/login/student');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!userData) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <h1 className="text-xl font-bold text-gray-900">
                Placement Portal
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700">
                {userData.personalInfo.firstName} {userData.personalInfo.lastName}
              </span>
              <button
                onClick={handleLogout}
                className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700 transition-colors"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Welcome Section */}
        <div className="bg-white rounded-lg shadow p-6 mb-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Welcome back, {userData.personalInfo.firstName}!
          </h2>
          <p className="text-gray-600">
            {userData.academicInfo.enrollmentNumber} • {userData.academicInfo.branch}
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-blue-100 rounded-md p-3">
                <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Applications</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-green-100 rounded-md p-3">
                <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Shortlisted</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-yellow-100 rounded-md p-3">
                <svg className="h-6 w-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Interviews</p>
                <p className="text-2xl font-semibold text-gray-900">0</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0 bg-purple-100 rounded-md p-3">
                <svg className="h-6 w-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">CGPA</p>
                <p className="text-2xl font-semibold text-gray-900">{userData.academicInfo.cgpa}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Profile Card */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <div className="lg:col-span-2 bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Profile Information</h3>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Email:</span>
                <span className="font-medium text-gray-900">{userData.personalInfo.email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Phone:</span>
                <span className="font-medium text-gray-900">{userData.personalInfo.phone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Course:</span>
                <span className="font-medium text-gray-900">{userData.academicInfo.course}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Semester:</span>
                <span className="font-medium text-gray-900">{userData.academicInfo.semester}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Placement Status:</span>
                <span className={`font-medium ${
                  userData.placementInfo.placementStatus === 'Placed' 
                    ? 'text-green-600' 
                    : 'text-yellow-600'
                }`}>
                  {userData.placementInfo.placementStatus}
                </span>
              </div>
            </div>
            <div className="mt-6">
              <Link
                href="/dashboard/student/profile"
                className="w-full block text-center bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors"
              >
                Edit Profile
              </Link>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
            <div className="space-y-3">
              <button 
                onClick={() => router.push('/dashboard/student/browse-jobs')}
                className="w-full text-left px-4 py-3 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
              >
                <div className="font-medium text-blue-900">Browse Jobs</div>
                <div className="text-sm text-blue-600">Find new opportunities</div>
              </button>
              <button 
                onClick={() => router.push('/dashboard/student/my-applications')}
                className="w-full text-left px-4 py-3 bg-green-50 hover:bg-green-100 rounded-md transition-colors"
              >
                <div className="font-medium text-green-900">My Applications</div>
                <div className="text-sm text-green-600">Track your progress</div>
              </button>
              <button 
                onClick={() => router.push('/dashboard/student/profile')}
                className="w-full text-left px-4 py-3 bg-purple-50 hover:bg-purple-100 rounded-md transition-colors"
              >
                <div className="font-medium text-purple-900">Update Resume</div>
                <div className="text-sm text-purple-600">Keep profile updated</div>
              </button>
            </div>
          </div>
        </div>

        {/*Activities */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Available Job Opportunities</h3>
          {jobsLoading ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Loading opportunities...</p>
            </div>
          ) : jobs.length > 0 ? (
            <div className="space-y-4">
              {jobs.map((job) => (
                <div key={job._id} className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900">{job.companyName}</h4>
                      <p className="text-blue-600 font-medium">{job.jobDetails.jobRole}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">₹{job.packageDetails.ctc.toLocaleString()}</p>
                      <p className="text-sm text-gray-500">CTC</p>
                    </div>
                  </div>
                  <p className="text-gray-600 text-sm mb-3 line-clamp-2">{job.jobDetails.jobDescription}</p>
                  <div className="flex flex-wrap gap-2 mb-3">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                      {job.jobDetails.jobType}
                    </span>
                    <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                      {job.jobDetails.workMode}
                    </span>
                    <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                      Min CGPA: {job.eligibilityCriteria.minimumCGPA}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-sm text-gray-500">
                    <span>Applications: {job.appliedStudents?.length || 0}</span>
                    <span>Deadline: {new Date(job.timeline.registrationEndDate).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-8">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              <p className="mt-4 text-gray-500">No eligible opportunities available</p>
              <p className="text-sm text-gray-400">Check back later for new job postings</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}