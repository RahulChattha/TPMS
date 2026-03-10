// Path: /dashboard/admin/post-opportunity/page.jsx
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function PostOpportunityPage() {
  const router = useRouter();
  const [adminData, setAdminData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [companyFormData, setCompanyFormData] = useState({
    companyName: '',
    description: '',
    website: '',
    industry: '',
    jobDetails: {
      jobRole: '',
      jobDescription: '',
      jobType: 'Full-Time',
      workMode: 'On-site',
      locations: ''
    },
    packageDetails: {
      ctc: '',
      baseSalary: '',
      bond: {
        hasBond: false,
        duration: '',
        amount: ''
      }
    },
    eligibilityCriteria: {
      minimumCGPA: '6.0',
      allowedBacklogs: '0',
      courses: '',
      branches: '',
      graduationYear: ''
    },
    timeline: {
      registrationStartDate: '',
      registrationEndDate: '',
      driveDate: ''
    },
    contactPerson: {
      name: '',
      email: '',
      phone: ''
    }
  });

  // Check if admin is logged in
  useEffect(() => {
    const token = localStorage.getItem('authToken');
    const storedAdminData = localStorage.getItem('adminData');

    if (!token || !storedAdminData) {
      router.push('/login/admin');
      return;
    }

    try {
      const parsedAdminData = JSON.parse(storedAdminData);
      setAdminData(parsedAdminData);
    } catch (error) {
      console.error('Error parsing admin data:', error);
      router.push('/login/admin');
    } finally {
      setLoading(false);
    }
  }, [router]);

  const handleCompanyFormChange = (e) => {
    const { name, value, type, checked } = e.target;
    const keys = name.split('.');
    
    setCompanyFormData(prev => {
      let updatedData = JSON.parse(JSON.stringify(prev));
      let current = updatedData;
      
      for (let i = 0; i < keys.length - 1; i++) {
        if (!current[keys[i]]) current[keys[i]] = {};
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = type === 'checkbox' ? checked : value;
      return updatedData;
    });
  };

  const handleSubmitCompany = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setSubmitting(true);

    try {
      const token = localStorage.getItem('authToken');
      
      if (!token) {
        setErrorMessage('Authentication token not found');
        setSubmitting(false);
        return;
      }

      // Parse locations and graduation years
      const formData = {
        ...companyFormData,
        jobDetails: {
          ...companyFormData.jobDetails,
          locations: companyFormData.jobDetails.locations
            .split(',')
            .map(loc => loc.trim())
            .filter(loc => loc)
        },
        eligibilityCriteria: {
          ...companyFormData.eligibilityCriteria,
          courses: companyFormData.eligibilityCriteria.courses
            .split(',')
            .map(c => c.trim())
            .filter(c => c),
          branches: companyFormData.eligibilityCriteria.branches
            .split(',')
            .map(b => b.trim())
            .filter(b => b),
          graduationYear: companyFormData.eligibilityCriteria.graduationYear
            .split(',')
            .map(y => parseInt(y.trim()))
            .filter(y => !isNaN(y)),
          minimumCGPA: parseFloat(companyFormData.eligibilityCriteria.minimumCGPA),
          allowedBacklogs: parseInt(companyFormData.eligibilityCriteria.allowedBacklogs)
        },
        packageDetails: {
          ...companyFormData.packageDetails,
          ctc: parseFloat(companyFormData.packageDetails.ctc),
          baseSalary: companyFormData.packageDetails.baseSalary ? parseFloat(companyFormData.packageDetails.baseSalary) : null,
          bond: {
            ...companyFormData.packageDetails.bond,
            duration: companyFormData.packageDetails.bond.duration ? parseInt(companyFormData.packageDetails.bond.duration) : null,
            amount: companyFormData.packageDetails.bond.amount ? parseInt(companyFormData.packageDetails.bond.amount) : null
          }
        }
      };

      const response = await fetch('/api/Company', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      const data = await response.json();

      if (response.ok) {
        setSuccessMessage(`Company opportunity posted successfully! Job Role: ${data.data.jobRole}`);
        setCompanyFormData({
          companyName: '',
          description: '',
          website: '',
          industry: '',
          jobDetails: {
            jobRole: '',
            jobDescription: '',
            jobType: 'Full-Time',
            workMode: 'On-site',
            locations: ''
          },
          packageDetails: {
            ctc: '',
            baseSalary: '',
            bond: {
              hasBond: false,
              duration: '',
              amount: ''
            }
          },
          eligibilityCriteria: {
            minimumCGPA: '6.0',
            allowedBacklogs: '0',
            courses: '',
            branches: '',
            graduationYear: ''
          },
          timeline: {
            registrationStartDate: '',
            registrationEndDate: '',
            driveDate: ''
          },
          contactPerson: {
            name: '',
            email: '',
            phone: ''
          }
        });

        setTimeout(() => {
          setSuccessMessage('');
        }, 3000);
      } else {
        setErrorMessage(data.error || 'Failed to post company opportunity');
      }
    } catch (error) {
      console.error('Error posting company:', error);
      setErrorMessage(error.message || 'Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!adminData) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-purple-50">
      {/* Navigation Bar */}
      <nav className="bg-gradient-to-r from-purple-600 to-indigo-600 shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <Link href="/dashboard/admin" className="text-white hover:text-purple-100 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
              </Link>
              <h1 className="text-2xl font-bold text-white">Post Company Opportunity</h1>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Success Message */}
        {successMessage && (
          <div className="mb-6 bg-green-50 border-l-4 border-green-600 text-green-700 px-4 py-3 rounded-lg flex items-start shadow-md">
            <svg className="w-5 h-5 mr-3 mt-0.5 flex-shrink-0 text-green-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-medium">Success!</p>
              <p>{successMessage}</p>
            </div>
          </div>
        )}

        {/* Error Message */}
        {errorMessage && (
          <div className="mb-6 bg-red-50 border-l-4 border-red-600 text-red-700 px-4 py-3 rounded-lg flex items-start shadow-md">
            <svg className="w-5 h-5 mr-3 mt-0.5 flex-shrink-0 text-red-600" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <div>
              <p className="font-medium">Error!</p>
              <p>{errorMessage}</p>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmitCompany} className="space-y-8">
          {/* Basic Information */}
          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-blue-600">
            <div className="flex items-center mb-4">
              <div className="bg-blue-100 p-2 rounded-lg mr-3">
                <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-blue-900">Basic Information</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Company Name *</label>
                <input
                  type="text"
                  name="companyName"
                  placeholder="e.g., TCS, Google, Microsoft"
                  value={companyFormData.companyName}
                  onChange={handleCompanyFormChange}
                  required
                  className="w-full px-3 py-2 border-2 border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-blue-700 mb-1">Industry *</label>
                <input
                  type="text"
                  name="industry"
                  placeholder="e.g., IT, Finance, Manufacturing"
                  value={companyFormData.industry}
                  onChange={handleCompanyFormChange}
                  required
                  className="w-full px-3 py-2 border-2 border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-blue-700 mb-1 mt-4">Description *</label>
              <textarea
                name="description"
                placeholder="Brief description about the company"
                value={companyFormData.description}
                onChange={handleCompanyFormChange}
                required
                className="w-full px-3 py-2 border-2 border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
                rows="3"
              ></textarea>
            </div>
            <div>
              <label className="block text-sm font-medium text-blue-700 mb-1 mt-4">Website URL</label>
              <input
                type="url"
                name="website"
                placeholder="https://www.company.com"
                value={companyFormData.website}
                onChange={handleCompanyFormChange}
                className="w-full px-3 py-2 border-2 border-blue-200 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              />
            </div>
          </div>

          {/* Job Details */}
          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-green-600">
            <div className="flex items-center mb-4">
              <div className="bg-green-100 p-2 rounded-lg mr-3">
                <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-green-900">Job Details</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-green-700 mb-1">Job Role *</label>
                <input
                  type="text"
                  name="jobDetails.jobRole"
                  placeholder="e.g., Software Engineer, Data Scientist"
                  value={companyFormData.jobDetails.jobRole}
                  onChange={handleCompanyFormChange}
                  required
                  className="w-full px-3 py-2 border-2 border-green-200 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-green-700 mb-1">Job Type *</label>
                <select
                  name="jobDetails.jobType"
                  value={companyFormData.jobDetails.jobType}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-green-200 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                >
                  <option value="Full-Time">Full-Time</option>
                  <option value="Internship">Internship</option>
                  <option value="Part-Time">Part-Time</option>
                  <option value="Contract">Contract</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-green-700 mb-1">Work Mode *</label>
                <select
                  name="jobDetails.workMode"
                  value={companyFormData.jobDetails.workMode}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-green-200 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                >
                  <option value="On-site">On-site</option>
                  <option value="Remote">Remote</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-green-700 mb-1">Locations</label>
                <input
                  type="text"
                  name="jobDetails.locations"
                  placeholder="e.g., Bangalore, Mumbai, Pune (comma separated)"
                  value={companyFormData.jobDetails.locations}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-green-200 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-green-700 mb-1 mt-4">Job Description *</label>
              <textarea
                name="jobDetails.jobDescription"
                placeholder="Detailed job description, responsibilities, and requirements"
                value={companyFormData.jobDetails.jobDescription}
                onChange={handleCompanyFormChange}
                required
                className="w-full px-3 py-2 border-2 border-green-200 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all"
                rows="4"
              ></textarea>
            </div>
          </div>

          {/* Package Details */}
          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-yellow-600">
            <div className="flex items-center mb-4">
              <div className="bg-yellow-100 p-2 rounded-lg mr-3">
                <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-yellow-900">Package Details</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-yellow-700 mb-1">CTC (LPA) *</label>
                <input
                  type="number"
                  step="0.1"
                  name="packageDetails.ctc"
                  placeholder="e.g., 8.5"
                  value={companyFormData.packageDetails.ctc}
                  onChange={handleCompanyFormChange}
                  required
                  className="w-full px-3 py-2 border-2 border-yellow-200 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-yellow-700 mb-1">Base Salary (LPA)</label>
                <input
                  type="number"
                  step="0.1"
                  name="packageDetails.baseSalary"
                  placeholder="e.g., 6.5"
                  value={companyFormData.packageDetails.baseSalary}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-yellow-200 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all"
                />
              </div>
            </div>
            
            <div className="mt-4">
              <label className="flex items-center">
                <input
                  type="checkbox"
                  name="packageDetails.bond.hasBond"
                  checked={companyFormData.packageDetails.bond.hasBond}
                  onChange={handleCompanyFormChange}
                  className="w-4 h-4 text-yellow-600"
                />
                <span className="ml-2 text-yellow-700 font-medium">Company has Bond</span>
              </label>
            </div>

            {companyFormData.packageDetails.bond.hasBond && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 p-3 bg-yellow-50 rounded-lg border-2 border-yellow-200">
                <div>
                  <label className="block text-sm font-medium text-yellow-700 mb-1">Bond Duration (years)</label>
                  <input
                    type="number"
                    name="packageDetails.bond.duration"
                    placeholder="e.g., 2"
                    value={companyFormData.packageDetails.bond.duration}
                    onChange={handleCompanyFormChange}
                    className="w-full px-3 py-2 border-2 border-yellow-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-yellow-700 mb-1">Bond Amount (₹)</label>
                  <input
                    type="number"
                    name="packageDetails.bond.amount"
                    placeholder="e.g., 100000"
                    value={companyFormData.packageDetails.bond.amount}
                    onChange={handleCompanyFormChange}
                    className="w-full px-3 py-2 border-2 border-yellow-300 rounded-md focus:outline-none focus:ring-2 focus:ring-yellow-500 focus:border-yellow-500 transition-all"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Eligibility Criteria */}
          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-purple-600">
            <div className="flex items-center mb-4">
              <div className="bg-purple-100 p-2 rounded-lg mr-3">
                <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-purple-900">Eligibility Criteria</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-purple-700 mb-1">Minimum CGPA *</label>
                <input
                  type="number"
                  step="0.1"
                  name="eligibilityCriteria.minimumCGPA"
                  placeholder="e.g., 7.0"
                  value={companyFormData.eligibilityCriteria.minimumCGPA}
                  onChange={handleCompanyFormChange}
                  required
                  className="w-full px-3 py-2 border-2 border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-purple-700 mb-1">Allowed Backlogs</label>
                <input
                  type="number"
                  name="eligibilityCriteria.allowedBacklogs"
                  placeholder="e.g., 0"
                  value={companyFormData.eligibilityCriteria.allowedBacklogs}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                />
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-purple-700 mb-1">Courses</label>
                <input
                  type="text"
                  name="eligibilityCriteria.courses"
                  placeholder="e.g., B.Tech, B.E (comma separated)"
                  value={companyFormData.eligibilityCriteria.courses}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-purple-700 mb-1">Branches</label>
                <input
                  type="text"
                  name="eligibilityCriteria.branches"
                  placeholder="e.g., CSE, IT, ECE (comma separated)"
                  value={companyFormData.eligibilityCriteria.branches}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
                />
              </div>
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-purple-700 mb-1">Graduation Years</label>
              <input
                type="text"
                name="eligibilityCriteria.graduationYear"
                placeholder="e.g., 2024, 2025 (comma separated)"
                value={companyFormData.eligibilityCriteria.graduationYear}
                onChange={handleCompanyFormChange}
                className="w-full px-3 py-2 border-2 border-purple-200 rounded-md focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
              />
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-indigo-600">
            <div className="flex items-center mb-4">
              <div className="bg-indigo-100 p-2 rounded-lg mr-3">
                <svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-indigo-900">Timeline</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-indigo-700 mb-1">Registration Start *</label>
                <input
                  type="datetime-local"
                  name="timeline.registrationStartDate"
                  value={companyFormData.timeline.registrationStartDate}
                  onChange={handleCompanyFormChange}
                  required
                  className="w-full px-3 py-2 border-2 border-indigo-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-indigo-700 mb-1">Registration End *</label>
                <input
                  type="datetime-local"
                  name="timeline.registrationEndDate"
                  value={companyFormData.timeline.registrationEndDate}
                  onChange={handleCompanyFormChange}
                  required
                  className="w-full px-3 py-2 border-2 border-indigo-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-indigo-700 mb-1">Drive Date</label>
                <input
                  type="datetime-local"
                  name="timeline.driveDate"
                  value={companyFormData.timeline.driveDate}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-indigo-200 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Contact Person */}
          <div className="bg-white rounded-lg shadow-lg p-6 border-l-4 border-pink-600">
            <div className="flex items-center mb-4">
              <div className="bg-pink-100 p-2 rounded-lg mr-3">
                <svg className="w-5 h-5 text-pink-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-pink-900">Contact Person</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-pink-700 mb-1">Name</label>
                <input
                  type="text"
                  name="contactPerson.name"
                  placeholder="HR Manager Name"
                  value={companyFormData.contactPerson.name}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-pink-200 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-pink-700 mb-1">Email</label>
                <input
                  type="email"
                  name="contactPerson.email"
                  placeholder="hr@company.com"
                  value={companyFormData.contactPerson.email}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-pink-200 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-pink-700 mb-1">Phone</label>
                <input
                  type="tel"
                  name="contactPerson.phone"
                  placeholder="9876543210"
                  value={companyFormData.contactPerson.phone}
                  onChange={handleCompanyFormChange}
                  className="w-full px-3 py-2 border-2 border-pink-200 rounded-md focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-pink-500 transition-all"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-lg shadow-lg p-6 flex justify-between border-2 border-purple-200">
            <Link 
              href="/dashboard/admin"
              className="px-6 py-2 border-2 border-gray-300 rounded-md text-gray-700 hover:bg-gray-100 hover:border-gray-400 transition-all font-medium"
            >
              Back to Dashboard
            </Link>
            <button
              type="submit"
              disabled={submitting}
              className="px-8 py-2 bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-md hover:from-purple-700 hover:to-indigo-700 transition-all font-medium shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? 'Posting...' : 'Post Opportunity'}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}
