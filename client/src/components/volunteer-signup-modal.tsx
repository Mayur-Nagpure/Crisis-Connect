import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { validateIndianPhone } from "@/lib/phoneValidation";
import { redirectToAuth } from "@/lib/authUtils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";

interface VolunteerSignupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface VolunteerData {
  phone: string;
  isAvailable: boolean;
  latitude?: number;
  longitude?: number;
}

export default function VolunteerSignupModal({ isOpen, onClose }: VolunteerSignupModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState<VolunteerData>({
    phone: '',
    isAvailable: false,
  });
  const [isUsingLocation, setIsUsingLocation] = useState(false);

  const getCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast({
        title: "Location Not Supported",
        description: "Your browser doesn't support geolocation",
        variant: "destructive",
      });
      return;
    }

    setIsUsingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        console.log('Captured:', position.coords.latitude, position.coords.longitude); 
        setFormData(prev => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        }));
        setIsUsingLocation(false);
        toast({
          title: "Location Captured",
          description: "Your location has been set for volunteer matching",
        });
      },
      (error) => {
        setIsUsingLocation(false);
        toast({
          title: "Location Error",
          description: "Failed to get your location. You can set it later.",
          variant: "destructive",
        });
        console.error("Geolocation error:", error);
      }
    );
  };

  const handleGoogleSignup = () => {
    if (!validateIndianPhone(formData.phone)) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid phone number",
        variant: "destructive",
      });
      return;
    }

    // Store volunteer data in sessionStorage for post-auth processing
    sessionStorage.setItem('volunteerSignupData', JSON.stringify(formData));
    
    // Redirect to Google OAuth with volunteer type
    redirectToAuth('volunteer');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md w-full mx-auto">
        <DialogHeader>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-trust rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="fas fa-hands-helping text-white text-2xl"></i>
            </div>
            <DialogTitle className="text-2xl font-bold text-charcoal mb-3">
              Volunteer
            </DialogTitle>
            <p className="text-gray-600">
              Join our network of volunteers and make a real difference in your community.
            </p>
          </div>
        </DialogHeader>

        <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
          <div>
            <Input
              type="tel"
              placeholder="Indian Phone Number (+91)"
              value={formData.phone}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              data-testid="input-volunteer-phone"
            />
          </div>

          <div className="flex space-x-2">
            <Button
              type="button"
              variant="outline"
              onClick={getCurrentLocation}
              disabled={isUsingLocation}
              className="flex-1 text-sm"
              data-testid="button-volunteer-location"
            >
              {isUsingLocation ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500 mr-2"></div>
                  Getting...
                </>
              ) : (
                <>
                  <i className="fas fa-location-arrow mr-1"></i>
                  Use My Location
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1 text-sm"
              data-testid="button-manual-volunteer-location"
            >
              <i className="fas fa-map-marker-alt mr-1"></i>
              Set Manually
            </Button>
          </div>

          <div className="flex items-center space-x-2 text-sm text-gray-600">
            <Checkbox
              id="availability"
              checked={formData.isAvailable}
              onCheckedChange={(checked) => setFormData(prev => ({ ...prev, isAvailable: !!checked }))}
              data-testid="checkbox-availability"
            />
            <label htmlFor="availability">
              I'm available to respond to emergencies now
            </label>
          </div>

          <Button
            type="button"
            onClick={handleGoogleSignup}
            className="w-full bg-trust hover:bg-blue-600 text-white flex items-center justify-center space-x-2"
            data-testid="button-volunteer-google-signup"
          >
            <i className="fab fa-google"></i>
            <span>Join as Volunteer</span>
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
