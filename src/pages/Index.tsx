import { useState } from "react";
import Navbar from "@/components/Navbar";
import AlertCard from "@/components/AlertCard";
import MapView from "@/components/MapView";
import AmbulanceTracker from "@/components/AmbulanceTracker";
import HospitalSidebar from "@/components/HospitalSidebar";
import StatsBar from "@/components/StatsBar";
import { mockAlerts, mockHospitals, mockAmbulanceSteps } from "@/lib/mockData";

const Index = () => {
  const [activeTab, setActiveTab] = useState("dashboard");

  return (
    <div className="min-h-screen bg-background">
      <Navbar activeTab={activeTab} onTabChange={setActiveTab} />

      <main className="p-4 lg:p-6 max-w-[1600px] mx-auto space-y-4">
        {activeTab === "dashboard" && (
          <>
            <StatsBar />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left – Alerts */}
              <div className="lg:col-span-3 space-y-3">
                <h3 className="text-sm font-semibold text-foreground px-1">Emergency Alerts</h3>
                {mockAlerts.map((alert, i) => (
                  <AlertCard key={alert.id} alert={alert} index={i} />
                ))}
              </div>

              {/* Center – Map + Ambulance */}
              <div className="lg:col-span-6 space-y-4">
                <div className="h-[420px]">
                  <MapView alerts={mockAlerts} hospitals={mockHospitals} />
                </div>
                <AmbulanceTracker steps={mockAmbulanceSteps} />
              </div>

              {/* Right – Hospitals */}
              <div className="lg:col-span-3">
                <HospitalSidebar hospitals={mockHospitals} />
              </div>
            </div>
          </>
        )}

        {activeTab === "alerts" && (
          <div className="max-w-2xl mx-auto space-y-3">
            <h2 className="text-lg font-semibold text-foreground">All Alerts</h2>
            {mockAlerts.map((alert, i) => (
              <AlertCard key={alert.id} alert={alert} index={i} />
            ))}
          </div>
        )}

        {activeTab === "hospitals" && (
          <div className="max-w-2xl mx-auto">
            <HospitalSidebar hospitals={mockHospitals} />
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;
