import { useState, useEffect } from 'react';
import { patientAPI } from '../../utils/api';
import { toast } from 'react-toastify';
import { format } from 'date-fns';

const DietPlan = () => {
  const [dietPlans, setDietPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activePlan, setActivePlan] = useState(null);

  useEffect(() => {
    fetchDietPlans();
  }, []);

  const fetchDietPlans = async () => {
    try {
      const res = await patientAPI.getAllDietPlans();
      setDietPlans(res.data);
      // Set the most recent plan as active
      if (res.data.length > 0) {
        setActivePlan(res.data[0]);
      }
    } catch (error) {
      toast.error('Failed to load diet plans');
    } finally {
      setLoading(false);
    }
  };

  const handlePlanSelect = (plan) => {
    setActivePlan(plan);
  };

  const getMealIcon = (mealType) => {
    const icons = {
      breakfast: '🌅',
      lunch: '🌞',
      dinner: '🌙',
      snacks: '🍎'
    };
    return icons[mealType.toLowerCase()] || '🍽️';
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">My Diet Plans</h1>

        {dietPlans.length === 0 ? (
          <div className="bg-white rounded-xl shadow-md p-12 text-center">
            <svg className="w-16 h-16 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <p className="text-gray-500 text-lg">No diet plans assigned yet</p>
            <p className="text-gray-400 text-sm mt-2">Your doctor will create a personalized diet plan for you</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Diet Plans List */}
            <div className="lg:col-span-1">
              <div className="bg-white rounded-xl shadow-md p-4">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Your Plans</h2>
                <div className="space-y-3">
                  {dietPlans.map((plan) => (
                    <button
                      key={plan._id}
                      onClick={() => handlePlanSelect(plan)}
                      className={`w-full text-left p-4 rounded-lg transition-all ${
                        activePlan?._id === plan._id
                          ? 'bg-indigo-50 border-2 border-indigo-600'
                          : 'bg-gray-50 border-2 border-transparent hover:bg-gray-100'
                      }`}
                    >
                      <h3 className="font-medium text-gray-900">{plan.title}</h3>
                      <p className="text-sm text-gray-500 mt-1">
                        {format(new Date(plan.createdAt), 'MMM dd, yyyy')}
                      </p>
                      <p className="text-xs text-gray-400 mt-1">
                        By Dr. {plan.doctorId?.userId?.name}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Active Plan Details */}
            <div className="lg:col-span-2">
              {activePlan ? (
                <div className="space-y-6">
                  {/* Plan Header */}
                  <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-md p-6 text-white">
                    <h2 className="text-2xl font-bold mb-2">{activePlan.title}</h2>
                    <p className="text-indigo-100 mb-4">{activePlan.description}</p>
                    <div className="flex flex-wrap gap-4 text-sm">
                      <div className="flex items-center">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                        </svg>
                        Dr. {activePlan.doctorId?.userId?.name}
                      </div>
                      <div className="flex items-center">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                        {format(new Date(activePlan.createdAt), 'MMMM dd, yyyy')}
                      </div>
                    </div>
                  </div>

                  {/* Meal Plan */}
                  <div className="bg-white rounded-xl shadow-md p-6">
                    <h3 className="text-xl font-semibold text-gray-900 mb-6">Daily Meal Plan</h3>
                    <div className="space-y-6">
                      {activePlan.meals?.map((meal, index) => (
                        <div key={index} className="border-l-4 border-indigo-600 pl-4">
                          <div className="flex items-center mb-2">
                            <span className="text-2xl mr-2">{getMealIcon(meal.mealType)}</span>
                            <h4 className="text-lg font-semibold text-gray-900 capitalize">
                              {meal.mealType}
                            </h4>
                            {meal.time && (
                              <span className="ml-auto text-sm text-gray-500">{meal.time}</span>
                            )}
                          </div>
                          <div className="space-y-2">
                            {meal.items?.map((item, idx) => (
                              <div key={idx} className="flex justify-between items-start text-sm">
                                <span className="text-gray-700">• {item.name}</span>
                                {item.quantity && (
                                  <span className="text-gray-500 ml-4">{item.quantity}</span>
                                )}
                              </div>
                            ))}
                          </div>
                          {meal.notes && (
                            <p className="text-sm text-gray-500 italic mt-2">
                              Note: {meal.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Nutritional Guidelines */}
                  {activePlan.guidelines && activePlan.guidelines.length > 0 && (
                    <div className="bg-white rounded-xl shadow-md p-6">
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">
                        Guidelines & Tips
                      </h3>
                      <ul className="space-y-3">
                        {activePlan.guidelines.map((guideline, index) => (
                          <li key={index} className="flex items-start">
                            <svg className="w-5 h-5 text-green-500 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                            </svg>
                            <span className="text-gray-700">{guideline}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {/* Foods to Avoid */}
                  {activePlan.restrictions && activePlan.restrictions.length > 0 && (
                    <div className="bg-white rounded-xl shadow-md p-6">
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">
                        Foods to Avoid
                      </h3>
                      <div className="flex flex-wrap gap-2">
                        {activePlan.restrictions.map((restriction, index) => (
                          <span
                            key={index}
                            className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-sm"
                          >
                            {restriction}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Calorie Target */}
                  {activePlan.calorieTarget && (
                    <div className="bg-white rounded-xl shadow-md p-6">
                      <h3 className="text-xl font-semibold text-gray-900 mb-4">
                        Daily Calorie Target
                      </h3>
                      <div className="flex items-center justify-center">
                        <div className="text-center">
                          <p className="text-5xl font-bold text-indigo-600">
                            {activePlan.calorieTarget}
                          </p>
                          <p className="text-gray-500 mt-2">calories per day</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Additional Notes */}
                  {activePlan.notes && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
                      <div className="flex items-start">
                        <svg className="w-6 h-6 text-amber-600 mr-3 mt-0.5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div>
                          <h4 className="font-semibold text-amber-900 mb-2">Additional Notes</h4>
                          <p className="text-amber-800">{activePlan.notes}</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="bg-white rounded-xl shadow-md p-12 text-center">
                  <p className="text-gray-500">Select a diet plan to view details</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DietPlan;