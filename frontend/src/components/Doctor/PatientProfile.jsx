import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { patientAPI, appointmentAPI } from '../../utils/api';
import { toast } from 'react-toastify';

const PatientProfileView = () => {
  const { patientId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [patient, setPatient] = useState(null);
  const [medicalHistory, setMedicalHistory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showDietPlanModal, setShowDietPlanModal] = useState(false);
  const [appointment, setAppointment] = useState(null);
  const [dietPlan, setDietPlan] = useState({
    illness: '',
    duration: '7 days',
    plan: [],
    restrictions: [],
    recommendations: [],
    notes: ''
  });

  useEffect(() => {
    fetchPatientProfile();
    const params = new URLSearchParams(location.search);
    const apptId = params.get('appointmentId');
    if (apptId) {
      fetchAppointment(apptId);
    }
  }, [patientId]);

  const fetchPatientProfile = async () => {
    try {
      const res = await patientAPI.getPatientProfile(patientId);
      setPatient(res.data.patient);
      setMedicalHistory(res.data.medicalHistory);
    } catch (error) {
      toast.error('Failed to load patient profile');
      console.error('Profile error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAppointment = async (appointmentId) => {
    try {
      const res = await appointmentAPI.getById(appointmentId);
      setAppointment(res.data);
      // Prefill illness from symptoms keywords if empty
      if (!dietPlan.illness && res.data?.symptoms) {
        const s = res.data.symptoms.toLowerCase();
        let illness = '';
        if (s.includes('diabetes')) illness = 'Diabetes';
        else if (s.includes('hypertension') || s.includes('bp')) illness = 'Hypertension';
        else if (s.includes('fever')) illness = 'Fever';
        else if (s.includes('cold') || s.includes('cough')) illness = 'Cold/Cough';
        setDietPlan({
          ...dietPlan,
          illness,
          recommendations: illness ? ['Stay hydrated', 'Balanced diet', 'Regular light exercise'] : dietPlan.recommendations,
          restrictions: illness === 'Diabetes' ? ['Sugar', 'Refined carbs']
            : illness === 'Hypertension' ? ['High salt', 'Processed foods']
            : illness === 'Fever' ? ['Fried foods']
            : illness === 'Cold/Cough' ? ['Cold beverages']
            : dietPlan.restrictions,
          notes: res.data.symptoms
        });
      }
    } catch (error) {
      // ignore
    }
  };

  const handleCreateDietPlan = async () => {
    try {
      await patientAPI.createDietPlan(patientId, dietPlan);
      toast.success('Diet plan created successfully');
      setShowDietPlanModal(false);
      setDietPlan({
        illness: '',
        duration: '7 days',
        plan: [],
        restrictions: [],
        recommendations: [],
        notes: ''
      });
    } catch (error) {
      toast.error('Failed to create diet plan');
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient Not Found</h2>
          <button
            onClick={() => navigate(-1)}
            className="text-indigo-600 hover:text-indigo-800"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-6">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center text-gray-600 hover:text-gray-900 mb-4"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Appointments
          </button>
          <h1 className="text-3xl font-bold text-gray-900">Patient Profile</h1>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Patient Info Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-md p-6">
              <div className="text-center">
                <div className="bg-gradient-to-br from-indigo-500 to-purple-600 text-white w-24 h-24 rounded-full flex items-center justify-center font-bold text-4xl mx-auto mb-4">
                  {patient.name?.charAt(0).toUpperCase()}
                </div>
                <h2 className="text-2xl font-semibold text-gray-900">{patient.name}</h2>
                <p className="text-gray-600 mt-1">{patient.email}</p>
                {patient.phone && (
                  <p className="text-gray-600 mt-1">📞 {patient.phone}</p>
                )}
              </div>

              <div className="mt-6 space-y-3">
                <div className="flex items-center text-sm">
                  <svg className="w-5 h-5 text-gray-400 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                  <span className="text-gray-700">Patient ID: {patient._id?.slice(-8)}</span>
                </div>
                
                {patient.address && (
                  <div className="flex items-start text-sm">
                    <svg className="w-5 h-5 text-gray-400 mr-3 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <div className="text-gray-700">
                      {patient.address.street && <p>{patient.address.street}</p>}
                      {patient.address.city && patient.address.state && (
                        <p>{patient.address.city}, {patient.address.state}</p>
                      )}
                      {patient.address.zipCode && <p>{patient.address.zipCode}</p>}
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => setShowDietPlanModal(true)}
                className="w-full mt-6 bg-indigo-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-indigo-700 transition-colors"
              >
                Create Diet Plan
              </button>
            </div>
          </div>

          {/* Medical History Card */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-xl shadow-md p-6">
              <h3 className="text-2xl font-semibold text-gray-900 mb-6">Medical History</h3>
              {appointment?.symptoms && (
                <div className="mb-6 bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                  <h4 className="text-lg font-semibold text-indigo-900 mb-2">Reported Symptoms</h4>
                  <p className="text-sm text-indigo-800">{appointment.symptoms}</p>
                  <button
                    onClick={() => {
                      const s = appointment.symptoms.toLowerCase();
                      let illness = '';
                      if (s.includes('diabetes')) illness = 'Diabetes';
                      else if (s.includes('hypertension') || s.includes('bp')) illness = 'Hypertension';
                      else if (s.includes('fever')) illness = 'Fever';
                      else if (s.includes('cold') || s.includes('cough')) illness = 'Cold/Cough';
                      setDietPlan({
                        ...dietPlan,
                        illness,
                        recommendations: illness ? ['Stay hydrated', 'Balanced diet', 'Regular light exercise'] : dietPlan.recommendations,
                        restrictions: illness === 'Diabetes' ? ['Sugar', 'Refined carbs']
                          : illness === 'Hypertension' ? ['High salt', 'Processed foods']
                          : illness === 'Fever' ? ['Fried foods']
                          : illness === 'Cold/Cough' ? ['Cold beverages']
                          : dietPlan.restrictions,
                        notes: appointment.symptoms
                      });
                      toast.info('Diet plan prefilled from symptoms');
                    }}
                    className="mt-3 inline-flex items-center bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm hover:bg-indigo-700"
                  >
                    Generate From Symptoms
                  </button>
                </div>
              )}

              {!medicalHistory ? (
                <p className="text-gray-500 text-center py-8">No medical history available</p>
              ) : (
                <div className="space-y-6">
                  {/* Vitals */}
                  {medicalHistory.vitals && (
                    <div className="border-b border-gray-200 pb-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-4 flex items-center">
                        <svg className="w-5 h-5 text-indigo-600 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                        </svg>
                        Vitals
                      </h4>
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        {medicalHistory.vitals.height && (
                          <div className="bg-blue-50 p-4 rounded-lg">
                            <p className="text-xs text-gray-600 mb-1">Height</p>
                            <p className="text-lg font-semibold text-gray-900">{medicalHistory.vitals.height} cm</p>
                          </div>
                        )}
                        {medicalHistory.vitals.weight && (
                          <div className="bg-green-50 p-4 rounded-lg">
                            <p className="text-xs text-gray-600 mb-1">Weight</p>
                            <p className="text-lg font-semibold text-gray-900">{medicalHistory.vitals.weight} kg</p>
                          </div>
                        )}
                        {medicalHistory.vitals.bmi && (
                          <div className="bg-purple-50 p-4 rounded-lg">
                            <p className="text-xs text-gray-600 mb-1">BMI</p>
                            <p className="text-lg font-semibold text-gray-900">{medicalHistory.vitals.bmi}</p>
                          </div>
                        )}
                        {medicalHistory.vitals.bloodPressure && (
                          <div className="bg-red-50 p-4 rounded-lg">
                            <p className="text-xs text-gray-600 mb-1">BP</p>
                            <p className="text-lg font-semibold text-gray-900">{medicalHistory.vitals.bloodPressure}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Blood Group */}
                  {medicalHistory.bloodGroup && (
                    <div className="border-b border-gray-200 pb-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-3">Blood Group</h4>
                      <span className="inline-block bg-red-100 text-red-800 px-4 py-2 rounded-full font-semibold">
                        {medicalHistory.bloodGroup}
                      </span>
                    </div>
                  )}

                  {/* Allergies */}
                  {medicalHistory.allergies && medicalHistory.allergies.length > 0 && (
                    <div className="border-b border-gray-200 pb-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-3 flex items-center">
                        <span className="text-red-500 mr-2">⚠️</span>
                        Allergies
                      </h4>
                      <div className="flex flex-wrap gap-2">
                        {medicalHistory.allergies.map((allergy, index) => (
                          <span
                            key={index}
                            className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm"
                          >
                            {allergy.name || allergy}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Chronic Diseases */}
                  {medicalHistory.chronicDiseases && medicalHistory.chronicDiseases.length > 0 && (
                    <div className="border-b border-gray-200 pb-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-3">Chronic Diseases</h4>
                      <div className="space-y-2">
                        {medicalHistory.chronicDiseases.map((disease, index) => (
                          <div key={index} className="flex items-center bg-yellow-50 p-3 rounded-lg">
                            <div className="bg-yellow-200 w-2 h-2 rounded-full mr-3"></div>
                            <span className="text-gray-900">{disease.name || disease}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Current Medications */}
                  {medicalHistory.currentMedications && medicalHistory.currentMedications.length > 0 && (
                    <div className="border-b border-gray-200 pb-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-3">Current Medications</h4>
                      <div className="space-y-2">
                        {medicalHistory.currentMedications.map((med, index) => (
                          <div key={index} className="bg-blue-50 p-3 rounded-lg">
                            <p className="font-medium text-gray-900">{med.name || med}</p>
                            {med.dosage && <p className="text-sm text-gray-600">{med.dosage}</p>}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Previous Surgeries */}
                  {medicalHistory.previousSurgeries && medicalHistory.previousSurgeries.length > 0 && (
                    <div className="border-b border-gray-200 pb-6">
                      <h4 className="text-lg font-semibold text-gray-900 mb-3">Previous Surgeries</h4>
                      <div className="space-y-3">
                        {medicalHistory.previousSurgeries.map((surgery, index) => (
                          <div key={index} className="bg-gray-50 p-4 rounded-lg">
                            <p className="font-medium text-gray-900">{surgery.name}</p>
                            {surgery.date && (
                              <p className="text-sm text-gray-600 mt-1">
                                {new Date(surgery.date).toLocaleDateString()}
                              </p>
                            )}
                            {surgery.hospital && (
                              <p className="text-sm text-gray-600">{surgery.hospital}</p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Family History */}
                  {medicalHistory.familyHistory && (
                    <div>
                      <h4 className="text-lg font-semibold text-gray-900 mb-3">Family History</h4>
                      <p className="text-gray-700 bg-gray-50 p-4 rounded-lg">
                        {medicalHistory.familyHistory}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Diet Plan Modal */}
      {showDietPlanModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-2xl font-semibold text-gray-900">Create Diet Plan</h3>
              <p className="text-gray-600 mt-1">For: {patient.name}</p>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Illness/Condition
                </label>
                <input
                  type="text"
                  value={dietPlan.illness}
                  onChange={(e) => setDietPlan({...dietPlan, illness: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="E.g., Diabetes, Hypertension"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Duration
                </label>
                <select
                  value={dietPlan.duration}
                  onChange={(e) => setDietPlan({...dietPlan, duration: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                >
                  <option value="7 days">7 Days</option>
                  <option value="14 days">14 Days</option>
                  <option value="30 days">30 Days</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Restrictions (comma-separated)
                </label>
                <input
                  type="text"
                  value={dietPlan.restrictions.join(', ')}
                  onChange={(e) => setDietPlan({...dietPlan, restrictions: e.target.value.split(',').map(r => r.trim())})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="E.g., Sugar, Salt, Fried foods"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Recommendations (comma-separated)
                </label>
                <input
                  type="text"
                  value={dietPlan.recommendations.join(', ')}
                  onChange={(e) => setDietPlan({...dietPlan, recommendations: e.target.value.split(',').map(r => r.trim())})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  placeholder="E.g., Drink plenty of water, Exercise daily"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Additional Notes
                </label>
                <textarea
                  value={dietPlan.notes}
                  onChange={(e) => setDietPlan({...dietPlan, notes: e.target.value})}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                  rows="4"
                  placeholder="Any additional instructions..."
                />
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end space-x-3">
              <button
                onClick={() => setShowDietPlanModal(false)}
                className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateDietPlan}
                className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium transition-colors"
              >
                Create Diet Plan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientProfileView;
