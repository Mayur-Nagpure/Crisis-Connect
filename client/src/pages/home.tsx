import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import Header from "@/components/header";
import LiveMap from "@/components/live-map";
import EmergencyModal from "@/components/emergency-modal";
// import UserSignupModal from "@/components/user-signup-modal";
import VolunteerSignupModal from "@/components/volunteer-signup-modal";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Home() {
  const { toast } = useToast();

  useEffect(() => {
  async function registerUserRole() {
    const volunteerDataJSON = sessionStorage.getItem('volunteerSignupData');
    const userDataJSON = sessionStorage.getItem('userSignupData');

    try {
      if (volunteerDataJSON) {
        // Volunteer signup flow
        const data = JSON.parse(volunteerDataJSON);
        
        // 1. Set role to volunteer
        const roleResponse = await fetch('/api/user/setRole', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ role: 'volunteer' }),
        });
        if (!roleResponse.ok) {
          const error = await roleResponse.json();
          throw new Error(error.message || 'Failed to set volunteer role');
        }

        // 2. Register volunteer status with location
        const statusResponse = await fetch('/api/volunteer/status', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            currentLat: data.latitude,
            currentLng: data.longitude,
            available: data.isAvailable,
          }),
        });
        if (!statusResponse.ok) {
          const error = await statusResponse.json();
          throw new Error(error.message || 'Failed to register volunteer status');
        }

        sessionStorage.removeItem('volunteerSignupData');
      } 
      // else if (userDataJSON) {
      //   // Normal user signup flow
      //   const userData = JSON.parse(userDataJSON);

      //   // Set role to 'user'
      //   const roleResponse = await fetch('/api/user/setRole', {
      //     method: 'POST',
      //     headers: { 'Content-Type': 'application/json' },
      //     credentials: 'include',
      //     body: JSON.stringify({ role: 'user' }),
      //   });
      //   if (!roleResponse.ok) {
      //     const error = await roleResponse.json();
      //     throw new Error(error.message || 'Failed to set user role');
      //   }

      //   sessionStorage.removeItem('userSignupData');
      // }
    } catch (err) {
      toast({
        title: 'Error',
        description: err.message || 'Something went wrong during registration',
        variant: 'destructive',
      });
    }
  }

  registerUserRole();
}, []);



  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  // const [isUserSignupOpen, setIsUserSignupOpen] = useState(false);
  const [isVolunteerSignupOpen, setIsVolunteerSignupOpen] = useState(false);
  const [isConfirmationOpen, setIsConfirmationOpen] = useState(false);
  const [requestId, setRequestId] = useState<string>("");

  // Fetch stats for display
  const { data: stats } = useQuery({
    queryKey: ["/api/stats"],
    refetchInterval: 5000, // Refresh every 30 seconds
  });

  // Load Leaflet CSS and JS
  useEffect(() => {
    // Load Leaflet CSS
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
    document.head.appendChild(link);

    // Load Leaflet JS
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
    script.onload = () => {
      console.log('Leaflet loaded successfully');
    };
    document.body.appendChild(script);

    return () => {
      document.head.removeChild(link);
      document.body.removeChild(script);
    };
  }, []);

  const handleEmergencySuccess = (id: string) => {
    setRequestId(id);
    setIsConfirmationOpen(true);
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />

      {/* Emergency Hero Section */}
      <section className="bg-gradient-to-br from-red-50 to-orange-50 py-12 md:py-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-4xl md:text-6xl font-bold text-charcoal mb-6">
            Need Help?
            <span className="text-emergency ml-2">We're Here.</span>
          </h1>

          <p className="text-xl text-gray-600 mb-12 max-w-2xl mx-auto">
            Connect instantly with nearby volunteers ready to help in your time of crisis.
            Fast, reliable, and available 24/7.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Button
              onClick={() => setIsEmergencyModalOpen(true)}
              className="bg-emergency hover:bg-red-600 text-white px-8 py-4 rounded-2xl text-xl font-semibold transition-all transform hover:scale-105 shadow-lg animate-pulse-emergency flex items-center space-x-3 min-w-[250px]"
              data-testid="button-emergency-help"
            >
              <i className="fas fa-exclamation-triangle text-2xl"></i>
              <span>EMERGENCY HELP</span>
            </Button>

            <Button
              onClick={() => setIsVolunteerSignupOpen(true)}
              className="bg-trust hover:bg-blue-600 text-white px-8 py-4 rounded-2xl text-lg font-medium transition-all flex items-center space-x-2 min-w-[250px]"
              data-testid="button-become-volunteer"
            >
              <i className="fas fa-heart text-xl"></i>
              <span>Become a Volunteer</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Stats Overview */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="text-4xl font-bold text-trust mb-2" data-testid="stat-active-volunteers">
                {(stats as any)?.activeVolunteers || 0}
              </div>
              <div className="text-gray-600">Active Volunteers</div>
            </div>
            {/* <div className="text-center">
              <div className="text-4xl font-bold text-success mb-2" data-testid="stat-resolved-requests">
                {(stats as any)?.resolvedRequests || 0}
              </div>
              <div className="text-gray-600">People Helped</div>
            </div> */}
            <div className="text-center">
              <div className="text-4xl font-bold text-warning mb-2" data-testid="stat-avg-response-time">
                {(stats as any)?.avgResponseTime || 0}
              </div>
              <div className="text-gray-600">Avg Response (min)</div>
            </div>
            <div className="text-center">
              <div className="text-4xl font-bold text-emergency mb-2" data-testid="stat-active-requests">
                {(stats as any)?.activeRequests || 0}
              </div>
              <div className="text-gray-600">Active Requests</div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Map */}
      <LiveMap />

      {/* User Type Selection */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-charcoal mb-4">Join Our Community</h2>
            <p className="text-gray-600 text-lg">Choose your role and help build a stronger, more connected community.</p>
          </div>
 
          {/* <div className="grid md:grid-cols-2 gap-8"> */}
            {/* User Registration Card */}
             {/*<div className="bg-gradient-to-br from-red-50 to-pink-50 rounded-2xl p-8 border border-red-100 hover:shadow-lg transition-shadow">
              <div className="text-center">
                <div className="w-16 h-16 bg-emergency rounded-full flex items-center justify-center mx-auto mb-6">
                  <i className="fas fa-user-friends text-white text-2xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-charcoal mb-4">Need Help?</h3>
                <p className="text-gray-600 mb-6">
                  Register to get priority access to volunteer network and track your requests.
                </p>
                <Button
                  onClick={() => setIsUserSignupOpen(true)}
                  className="w-full bg-emergency hover:bg-red-600 text-white"
                  data-testid="button-user-signup"
                >
                  <i className="fab fa-google mr-2"></i>
                  Sign Up for Help
                </Button>
              </div>
            </div> */}

            {/* Volunteer Registration Card */}
            <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-2xl p-8 border border-blue-100 hover:shadow-lg transition-shadow">
              <div className="text-center">
                <div className="w-16 h-16 bg-trust rounded-full flex items-center justify-center mx-auto mb-6">
                  <i className="fas fa-hands-helping text-white text-2xl"></i>
                </div>
                <h3 className="text-2xl font-bold text-charcoal mb-4">Volunteer</h3>
                <p className="text-gray-600 mb-6">
                  Join our network of volunteers and make a real difference in your community.
                </p>
                <Button
                  onClick={() => setIsVolunteerSignupOpen(true)}
                  className="w-full bg-trust hover:bg-blue-600 text-white"
                  data-testid="button-volunteer-signup"
                >
                  <i className="fab fa-google mr-2"></i>
                  Join as Volunteer
                </Button>
              </div>
            </div>
          </div>
        
      </section>

      {/* How It Works */}
      <section className="bg-white py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-charcoal mb-4">How CrisisConnect Works</h2>
            <p className="text-gray-600 text-lg">Simple, fast, and effective emergency response in three steps.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="w-16 h-16 bg-emergency rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-white text-2xl font-bold">1</span>
              </div>
              <h3 className="text-xl font-semibold text-charcoal mb-3">Request Help</h3>
              <p className="text-gray-600">
                Click the emergency button and provide your location and crisis details. No account required for emergencies.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-trust rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-white text-2xl font-bold">2</span>
              </div>
              <h3 className="text-xl font-semibold text-charcoal mb-3">Get Connected</h3>
              <p className="text-gray-600">
                Nearby volunteers are immediately notified and can respond to your location within minutes.
              </p>
            </div>

            <div className="text-center">
              <div className="w-16 h-16 bg-success rounded-full flex items-center justify-center mx-auto mb-6">
                <span className="text-white text-2xl font-bold">3</span>
              </div>
              <h3 className="text-xl font-semibold text-charcoal mb-3">Receive Help</h3>
              <p className="text-gray-600">
                Trained volunteers arrive to assist with your emergency situation and coordinate with official services if needed.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-charcoal text-gray-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid md:grid-cols-4 gap-8">
            <div className="md:col-span-2">
              <div className="flex items-center space-x-2 mb-4">
                <i className="fas fa-hands-helping text-trust text-2xl"></i>
                <h3 className="text-xl font-bold text-white">CrisisConnect</h3>
              </div>
              <p className="text-gray-400 mb-4 max-w-md">
                Connecting communities in times of crisis. Fast, reliable emergency response
                powered by local volunteers and advanced technology.
              </p>
              <div className="flex space-x-4">
                <a href="#" className="text-gray-400 hover:text-trust transition-colors">
                  <i className="fab fa-twitter text-xl"></i>
                </a>
                <a href="#" className="text-gray-400 hover:text-trust transition-colors">
                  <i className="fab fa-facebook text-xl"></i>
                </a>
                <a href="#" className="text-gray-400 hover:text-trust transition-colors">
                  <i className="fab fa-instagram text-xl"></i>
                </a>
              </div>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li><a href="#" className="text-gray-400 hover:text-white transition-colors">Emergency Help</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white transition-colors">Volunteer</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white transition-colors">Safety Tips</a></li>
                <li><a href="#" className="text-gray-400 hover:text-white transition-colors">Resources</a></li>
              </ul>
            </div>

            <div>
              <h4 className="font-semibold text-white mb-4">Contact</h4>
              <ul className="space-y-2">
                <li className="flex items-center space-x-2">
                  <i className="fas fa-phone text-trust"></i>
                  <span className="text-gray-400">+91 1800-CRISIS</span>
                </li>
                <li className="flex items-center space-x-2">
                  <i className="fas fa-envelope text-trust"></i>
                  <span className="text-gray-400">help@crisisconnect.in</span>
                </li>
                <li className="flex items-center space-x-2">
                  <i className="fas fa-clock text-trust"></i>
                  <span className="text-gray-400">24/7 Available</span>
                </li>
              </ul>
            </div>
          </div>

          <div className="border-t border-gray-700 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400 text-sm">
              © 2024 CrisisConnect. All rights reserved. Built with ❤️ for community safety.
            </p>
            <div className="flex space-x-6 mt-4 md:mt-0">
              <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">Privacy Policy</a>
              <a href="#" className="text-gray-400 hover:text-white text-sm transition-colors">Terms of Service</a>
            </div>
          </div>
        </div>
      </footer>

      {/* Modals */}
      <EmergencyModal
        isOpen={isEmergencyModalOpen}
        onClose={() => setIsEmergencyModalOpen(false)}
        onSuccess={handleEmergencySuccess}
      />

      {/* <UserSignupModal
        isOpen={isUserSignupOpen}
        onClose={() => setIsUserSignupOpen(false)}
      /> */}

      <VolunteerSignupModal
        isOpen={isVolunteerSignupOpen}
        onClose={() => setIsVolunteerSignupOpen(false)}
      />

      {/* Confirmation Modal */}
      <Dialog open={isConfirmationOpen} onOpenChange={setIsConfirmationOpen}>
        <DialogContent className="max-w-md w-full mx-auto">
          <DialogHeader>
            <div className="text-center">
              <div className="w-16 h-16 bg-success rounded-full flex items-center justify-center mx-auto mb-4">
                <i className="fas fa-check text-white text-2xl"></i>
              </div>
              <DialogTitle className="text-2xl font-bold text-charcoal mb-2">
                Help is Coming!
              </DialogTitle>
              <p className="text-gray-600 mb-4">
                Your emergency request has been sent to nearby volunteers.
                Someone will reach you soon. Please stay calm and be patient.
              </p>
              <p className="text-sm text-gray-500 mb-6">
                Request ID: <span className="font-mono text-trust" data-testid="text-request-id">#{requestId}</span>
              </p>
              <Button
                onClick={() => setIsConfirmationOpen(false)}
                className="w-full bg-trust hover:bg-blue-600 text-white"
                data-testid="button-confirmation-ok"
              >
                OK
              </Button>
            </div>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
