'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function BrowseJobsPage() {
  const router = useRouter();
  const [userData, setUserData] = useState(null);
  const [allJobs, setAllJobs] = useState([]);
  const [filteredJobs, setFilteredJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [showModal, setShowModal] = useState(false);

  // Filter states
  const [filters, setFilters] = useState({
    jobType: '',
    workMode: '',
    minSalary: 0,
    maxSalary: 100,
    company: '',
    searchTerm: ''
  });

  const [sortBy, setSortBy] = useState('newest');

  // Check if user is logged in
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedUserData = localStorage.getItem('userData');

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
    }
  }, [router]);

  // Check if student is eligible for a job
  const checkEligibility = (company, student) => {
    if (student.academicInfo.cgpa < company.eligibilityCriteria.minimumCGPA) {
      return false;
    }

    if (company.eligibilityCriteria.branches && company.eligibilityCriteria.branches.length > 0) {
      if (!company.eligibilityCriteria.branches.includes(student.academicInfo.branch)) {
        return false;
      }
    }

    if (company.eligibilityCriteria.courses && company.eligibilityCriteria.courses.length > 0) {
      if (!company.eligibilityCriteria.courses.includes(student.academicInfo.course)) {
        return false;
      }
    }

    if (company.eligibilityCriteria.graduationYear && company.eligibilityCriteria.graduationYear.length > 0) {
      if (!company.eligibilityCriteria.graduationYear.includes(student.academicInfo.expectedGraduationYear)) {
        return false;
      }
    }

    const studentBacklogs = student.academicInfo.backlogs || 0;
    if (studentBacklogs > company.eligibilityCriteria.allowedBacklogs) {
      return false;
    }

    const expectedDuration = 4;
    const hasGapYear = student.academicInfo.expectedGraduationYear > (student.academicInfo.yearOfAdmission + expectedDuration);
    if (hasGapYear && !company.eligibilityCriteria.gapYearAllowed) {
      return false;
    }

    const now = new Date();
    const registrationOpen = now >= new Date(company.timeline.registrationStartDate) &&
      now <= new Date(company.timeline.registrationEndDate) &&
      company.status === 'Active';
    if (!registrationOpen) {
      return false;
    }

    return true;
  };

  // Fetch all jobs
  const fetchJobs = async () => {
    if (!userData) return;

    setLoading(true);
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
        setAllJobs(data.data || []);
      } else {
        console.error('Failed to fetch jobs');
      }
    } catch (error) {
      console.error('Error fetching jobs:', error);
    } finally {
      setLoading(false);
    }
  };

  // Apply filters and sorting
  useEffect(() => {
    if (allJobs.length === 0) {
      setFilteredJobs([]);
      return;
    }

    let filtered = allJobs.filter(job => {
      // Check eligibility
      if (!checkEligibility(job, userData)) {
        return false;
      }

      // Search term filter
      if (filters.searchTerm) {
        const searchLower = filters.searchTerm.toLowerCase();
        if (!job.companyName.toLowerCase().includes(searchLower) &&
          !job.jobDetails.jobRole.toLowerCase().includes(searchLower) &&
          !job.jobDetails.jobDescription.toLowerCase().includes(searchLower)) {
          return false;
        }
      }

      // Job type filter
      if (filters.jobType && job.jobDetails.jobType !== filters.jobType) {
        return false;
      }

      // Work mode filter
      if (filters.workMode && job.jobDetails.workMode !== filters.workMode) {
        return false;
      }

      // Salary range filter
      const ctcInLakhs = job.packageDetails.ctc / 100000;
      if (ctcInLakhs < filters.minSalary || ctcInLakhs > filters.maxSalary) {
        return false;
      }

      // Company filter
      if (filters.company && job.companyName.toLowerCase() !== filters.company.toLowerCase()) {
        return false;
      }

      return true;
    });

    // Apply sorting
    if (sortBy === 'salary-high') {
      filtered.sort((a, b) => b.packageDetails.ctc - a.packageDetails.ctc);
    } else if (sortBy === 'salary-low') {
      filtered.sort((a, b) => a.packageDetails.ctc - b.packageDetails.ctc);
    } else if (sortBy === 'newest') {
      filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    }

    setFilteredJobs(filtered);
  }, [allJobs, filters, sortBy, userData]);

  // Fetch jobs when userData is available
  useEffect(() => {
    if (userData) {
      fetchJobs();
    }
  }, [userData]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({
      ...prev,
      [name]: name.includes('Salary') ? parseFloat(value) : value
    }));
  };

  const handleSearchChange = (e) => {
    setFilters(prev => ({
      ...prev,
      searchTerm: e.target.value
    }));
  };

  const handleClearFilters = () => {
    setFilters({
      jobType: '',
      workMode: '',
      minSalary: 0,
      maxSalary: 100,
      company: '',
      searchTerm: ''
    });
  };

  const handleApply = async (jobId) => {
    try {
      const token = localStorage.getItem('authToken');
      const response = await fetch('/api/Application/apply', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          companyId: jobId,
          studentId: userData._id
        })
      });

      if (response.ok) {
        alert('Application submitted successfully!');
        setShowModal(false);
        // Optionally refresh the jobs list
        fetchJobs();
      } else {
        const data = await response.json();
        alert(data.message || 'Failed to submit application');
      }
    } catch (error) {
      console.error('Error submitting application:', error);
      alert('Error submitting application');
    }
  };

  const openJobModal = (job) => {
    setSelectedJob(job);
    setShowModal(true);
  };

  const closeJobModal = () => {
    setShowModal(false);
    setSelectedJob(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading opportunities...</p>
        </div>
      </div>
    );
  }

  if (!userData) {
    return null;
  }

  // Get unique values for filter options
  const uniqueCompanies = [...new Set(allJobs.map(job => job.companyName))];
  const jobTypes = ['Full-Time', 'Internship', 'Part-Time', 'Contract'];
  const workModes = ['On-site', 'Remote', 'Hybrid'];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Navigation Bar */}
      <nav className="bg-white shadow-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <button
                onClick={() => router.back()}
                className="text-gray-600 hover:text-gray-900"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </button>
              <h1 className="text-xl font-bold text-gray-900">
                Browse Job Opportunities
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700 text-sm">
                {filteredJobs.length} opportunities found
              </span>
              <Link
                href="/dashboard/student"
                className="text-gray-600 hover:text-gray-900"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Sidebar - Filters */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-lg shadow p-6 sticky top-20">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Filters</h2>

              {/* Search */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Search
                </label>
                <input
                  type="text"
                  name="searchTerm"
                  value={filters.searchTerm}
                  onChange={handleSearchChange}
                  placeholder="Company, role, skills..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                />
              </div>

              {/* Job Type */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Job Type
                </label>
                <select
                  name="jobType"
                  value={filters.jobType}
                  onChange={handleFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Types</option>
                  {jobTypes.map(type => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              {/* Work Mode */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Work Mode
                </label>
                <select
                  name="workMode"
                  value={filters.workMode}
                  onChange={handleFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Modes</option>
                  {workModes.map(mode => (
                    <option key={mode} value={mode}>{mode}</option>
                  ))}
                </select>
              </div>

              {/* Company */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Company
                </label>
                <select
                  name="company"
                  value={filters.company}
                  onChange={handleFilterChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="">All Companies</option>
                  {uniqueCompanies.map(company => (
                    <option key={company} value={company}>{company}</option>
                  ))}
                </select>
              </div>

              {/* Salary Range */}
              <div className="mb-6">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Salary Range (LPA)
                </label>
                <div className="space-y-2">
                  <div>
                    <input
                      type="number"
                      name="minSalary"
                      value={filters.minSalary}
                      onChange={handleFilterChange}
                      placeholder="Min"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <input
                      type="number"
                      name="maxSalary"
                      value={filters.maxSalary}
                      onChange={handleFilterChange}
                      placeholder="Max"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              {/* Clear Filters */}
              <button
                onClick={handleClearFilters}
                className="w-full px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors text-sm font-medium"
              >
                Clear Filters
              </button>
            </div>
          </div>

          {/* Main Content - Job Listings */}
          <div className="lg:col-span-3">
            {/* Sort Options */}
            <div className="mb-6 flex justify-between items-center">
              <div className="text-sm text-gray-600">
                Showing {filteredJobs.length} opportunities
              </div>
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="newest">Newest First</option>
                <option value="salary-high">Highest Salary</option>
                <option value="salary-low">Lowest Salary</option>
              </select>
            </div>

            {/* Job Listings */}
            {filteredJobs.length > 0 ? (
              <div className="space-y-4">
                {filteredJobs.map((job) => (
                  <div
                    key={job._id}
                    className="bg-white rounded-lg shadow hover:shadow-lg transition-shadow p-6 border-l-4 border-blue-600"
                  >
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                      <div className="md:col-span-2">
                        <h3 className="text-xl font-semibold text-gray-900 mb-1">
                          {job.companyName}
                        </h3>
                        <p className="text-lg text-blue-600 font-medium mb-2">
                          {job.jobDetails.jobRole}
                        </p>
                        <div className="flex gap-2 flex-wrap mb-3">
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full font-medium">
                            {job.jobDetails.jobType}
                          </span>
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full font-medium">
                            {job.jobDetails.workMode}
                          </span>
                          {job.jobDetails.locations && job.jobDetails.locations.length > 0 && (
                            <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full font-medium">
                              {job.jobDetails.locations[0]}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="md:col-span-2 text-right">
                        <div className="mb-2">
                          <p className="text-2xl font-bold text-green-600">
                            ₹{(job.packageDetails.ctc / 100000).toFixed(2)}
                          </p>
                          <p className="text-xs text-gray-500">CTC (LPA)</p>
                        </div>
                        <div className="text-sm text-gray-600">
                          <p>Base: ₹{(job.packageDetails.baseSalary / 100000).toFixed(2)}L</p>
                          {job.packageDetails.bond?.hasBond && (
                            <p className="text-orange-600 font-medium">Bond: {job.packageDetails.bond.duration} years</p>
                          )}
                        </div>
                      </div>
                    </div>

                    <p className="text-gray-600 text-sm mb-4 line-clamp-3">
                      {job.jobDetails.jobDescription}
                    </p>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4 text-sm">
                      <div className="bg-gray-50 p-3 rounded">
                        <p className="text-gray-600">Min CGPA</p>
                        <p className="font-semibold text-gray-900">{job.eligibilityCriteria.minimumCGPA}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded">
                        <p className="text-gray-600">Applications</p>
                        <p className="font-semibold text-gray-900">{job.appliedStudents?.length || 0}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded">
                        <p className="text-gray-600">Posted</p>
                        <p className="font-semibold text-gray-900">{new Date(job.createdAt).toLocaleDateString()}</p>
                      </div>
                      <div className="bg-gray-50 p-3 rounded">
                        <p className="text-gray-600">Deadline</p>
                        <p className="font-semibold text-gray-900">{new Date(job.timeline.registrationEndDate).toLocaleDateString()}</p>
                      </div>
                    </div>

                    <div className="flex gap-3">
                      <button
                        onClick={() => openJobModal(job)}
                        className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors font-medium"
                      >
                        View Details
                      </button>
                      <button
                        onClick={() => handleApply(job._id)}
                        className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium"
                      >
                        Apply Now
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-lg shadow p-12 text-center">
                <svg className="mx-auto h-12 w-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
                <p className="text-gray-500 text-lg mb-2">No opportunities found</p>
                <p className="text-gray-400 text-sm">Try adjusting your filters or check back later</p>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Job Details Modal */}
      {showModal && selectedJob && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex justify-between items-start">
              <div>
                <h2 className="text-2xl font-bold text-white mb-1">
                  {selectedJob.companyName}
                </h2>
                <p className="text-blue-100">
                  {selectedJob.jobDetails.jobRole}
                </p>
              </div>
              <button
                onClick={closeJobModal}
                className="text-white hover:text-blue-100 transition-colors"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Modal Content */}
            <div className="px-6 py-8 space-y-6">
              {/* Salary Section */}
              <div className="bg-green-50 rounded-lg p-4 border border-green-200">
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-gray-600 text-sm">CTC</p>
                    <p className="text-2xl font-bold text-green-600">₹{(selectedJob.packageDetails.ctc / 100000).toFixed(2)}L</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Base Salary</p>
                    <p className="text-2xl font-bold text-blue-600">₹{(selectedJob.packageDetails.baseSalary / 100000).toFixed(2)}L</p>
                  </div>
                  <div>
                    <p className="text-gray-600 text-sm">Job Type</p>
                    <p className="text-lg font-bold text-purple-600">{selectedJob.jobDetails.jobType}</p>
                  </div>
                </div>
              </div>

              {/* Job Description */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Job Description</h3>
                <p className="text-gray-600 leading-relaxed">
                  {selectedJob.jobDetails.jobDescription}
                </p>
              </div>

              {/* Job Details */}
              <div className="grid grid-cols-2 gap-4">
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Work Mode</h4>
                  <p className="text-gray-900 font-medium">{selectedJob.jobDetails.workMode}</p>
                </div>
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Locations</h4>
                  <p className="text-gray-900 font-medium">
                    {selectedJob.jobDetails.locations?.join(', ') || 'Not specified'}
                  </p>
                </div>
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Industry</h4>
                  <p className="text-gray-900 font-medium">{selectedJob.industry}</p>
                </div>
                <div className="border border-gray-200 rounded-lg p-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">Website</h4>
                  <a
                    href={selectedJob.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:text-blue-800 font-medium break-all"
                  >
                    {selectedJob.website || 'N/A'}
                  </a>
                </div>
              </div>

              {/* Eligibility Criteria */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Eligibility Criteria</h3>
                <div className="space-y-3 bg-gray-50 p-4 rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Minimum CGPA</span>
                    <span className="font-medium text-gray-900">{selectedJob.eligibilityCriteria.minimumCGPA}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Max Backlogs</span>
                    <span className="font-medium text-gray-900">{selectedJob.eligibilityCriteria.allowedBacklogs}</span>
                  </div>
                  {selectedJob.eligibilityCriteria.branches?.length > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Branches</span>
                      <span className="font-medium text-gray-900">{selectedJob.eligibilityCriteria.branches.join(', ')}</span>
                    </div>
                  )}
                  {selectedJob.eligibilityCriteria.courses?.length > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Courses</span>
                      <span className="font-medium text-gray-900">{selectedJob.eligibilityCriteria.courses.join(', ')}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Gap Year Allowed</span>
                    <span className="font-medium text-gray-900">{selectedJob.eligibilityCriteria.gapYearAllowed ? 'Yes' : 'No'}</span>
                  </div>
                </div>
              </div>

              {/* Bond Information */}
              {selectedJob.packageDetails.bond?.hasBond && (
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <h4 className="font-semibold text-orange-900 mb-2">Bond Information</h4>
                  <p className="text-orange-800">
                    <span className="font-medium">Duration:</span> {selectedJob.packageDetails.bond.duration} years
                  </p>
                  <p className="text-orange-800">
                    <span className="font-medium">Amount:</span> ₹{(selectedJob.packageDetails.bond.amount / 100000).toFixed(2)}L
                  </p>
                </div>
              )}

              {/* Timeline */}
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-3">Timeline</h3>
                <div className="space-y-3 bg-blue-50 p-4 rounded-lg">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Registration Opens</span>
                    <span className="font-medium text-gray-900">{new Date(selectedJob.timeline.registrationStartDate).toLocaleDateString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Registration Closes</span>
                    <span className="font-medium text-gray-900">{new Date(selectedJob.timeline.registrationEndDate).toLocaleDateString()}</span>
                  </div>
                  {selectedJob.timeline.interviewDate && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Interview Date</span>
                      <span className="font-medium text-gray-900">{new Date(selectedJob.timeline.interviewDate).toLocaleDateString()}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-200">
              <button
                onClick={closeJobModal}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-100 transition-colors font-medium"
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleApply(selectedJob._id);
                  closeJobModal();
                }}
                className="flex-1 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium"
              >
                Apply Now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
