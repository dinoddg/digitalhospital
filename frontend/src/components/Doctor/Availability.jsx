import { useState, useEffect } from "react";
import { doctorAPI } from "../../utils/api";
import { toast } from "react-toastify";

const daysOfWeek = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

const Availability = () => {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  });
  const [availability, setAvailability] = useState(
    daysOfWeek.map((d) => ({ day: d, slots: [] }))
  );
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("09:30");

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await doctorAPI.getMyProfile();
      const avail = res.data?.availability || [];
      const merged = daysOfWeek.map((day) => {
        const found = avail.find((a) => a.day === day);
        return { day, slots: found?.slots || [] };
      });
      setAvailability(merged);
      const d = new Date(selectedDate);
      const dayName = d.toLocaleDateString("en-US", { weekday: "long" });
      setSelectedDay(dayName);
    } catch (error) {
      toast.error("Failed to load availability");
    } finally {
      setLoading(false);
    }
  };

  const getDayIndex = (day) => availability.findIndex((a) => a.day === day);

  const addSlot = () => {
    if (!startTime || !endTime) {
      toast.error("Select start and end time");
      return;
    }
    if (startTime >= endTime) {
      toast.error("End time must be after start time");
      return;
    }
    const idx = getDayIndex(selectedDay);
    const daySlots = availability[idx].slots;
    const exists = daySlots.some(
      (s) => s.startTime === startTime && s.endTime === endTime
    );
    if (exists) {
      toast.info("Slot already exists");
      return;
    }
    const updated = [...availability];
    updated[idx] = {
      ...updated[idx],
      slots: [...daySlots, { startTime, endTime, isBooked: false }],
    };
    setAvailability(updated);
  };

  const removeSlot = (i) => {
    const idx = getDayIndex(selectedDay);
    const daySlots = availability[idx].slots;
    const updatedDaySlots = daySlots.filter((_, si) => si !== i);
    const updated = [...availability];
    updated[idx] = { ...updated[idx], slots: updatedDaySlots };
    setAvailability(updated);
  };

  const saveAvailability = async () => {
    setSaving(true);
    try {
      await doctorAPI.updateAvailability({ availability });
      toast.success("Availability updated successfully");
    } catch (error) {
      toast.error("Failed to update availability");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const currentSlots = availability[getDayIndex(selectedDay)]?.slots || [];

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-6 mb-8 text-white">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold">My Availability</h1>
            <button
              onClick={saveAvailability}
              className="bg-white text-indigo-700 px-6 py-2 rounded-lg font-semibold hover:bg-indigo-50 shadow"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 md:p-8">
          <div className="mb-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div className="md:col-span-1">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Date
              </label>
              <input
                type="date"
                value={selectedDate}
                min={(() => {
                  const d = new Date();
                  const y = d.getFullYear();
                  const m = String(d.getMonth() + 1).padStart(2, "0");
                  const day = String(d.getDate()).padStart(2, "0");
                  return `${y}-${m}-${day}`;
                })()}
                max={(() => {
                  const d = new Date();
                  d.setDate(d.getDate() + 90);
                  const y = d.getFullYear();
                  const m = String(d.getMonth() + 1).padStart(2, "0");
                  const day = String(d.getDate()).padStart(2, "0");
                  return `${y}-${m}-${day}`;
                })()}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedDate(val);
                  const d = new Date(val);
                  const dayName = d.toLocaleDateString("en-US", {
                    weekday: "long",
                  });
                  setSelectedDay(dayName);
                }}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Adjust slots for the selected date's weekday
              </p>
            </div>
            <div className="md:col-span-2 flex flex-wrap gap-2">
              {daysOfWeek.map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`px-4 py-2 rounded-lg border text-sm font-medium ${
                    selectedDay === day
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-gray-100 text-gray-700 border-gray-300 hover:bg-gray-200"
                  }`}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Start Time
              </label>
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                End Time
              </label>
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              />
            </div>
            <div>
              <button
                type="button"
                onClick={addSlot}
                className="w-full bg-indigo-600 text-white px-4 py-3 rounded-lg font-medium hover:bg-indigo-700"
              >
                Add Slot
              </button>
            </div>
          </div>

          <div className="mt-8">
            <h2 className="text-xl font-semibold text-gray-900 mb-4">
              {selectedDay} Slots
            </h2>
            {currentSlots.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
                <p className="text-gray-500">No slots added for this day</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {currentSlots.map((slot, index) => (
                  <div
                    key={`${slot.startTime}-${slot.endTime}-${index}`}
                    className="p-3 border-2 rounded-lg"
                  >
                    <div className="font-medium text-gray-900">
                      {slot.startTime}
                    </div>
                    <div className="text-xs text-gray-600">
                      to {slot.endTime}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSlot(index)}
                      className="mt-2 text-red-600 hover:text-red-800 text-sm"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Availability;
