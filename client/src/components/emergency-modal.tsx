import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { validateIndianPhone } from "@/lib/phoneValidation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (requestId: string) => void;
}

interface EmergencyRequestData {
  title: string;
  description: string;
  phone: string;
  location: string;
  latitude?: number;
  longitude?: number;
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export default function EmergencyModal({ isOpen, onClose, onSuccess }: EmergencyModalProps) {
  const { toast } = useToast();
  const [formData, setFormData] = useState<Partial<EmergencyRequestData>>({
    priority: 'urgent'
  });
  const [isUsingLocation, setIsUsingLocation] = useState(false);

  const emergencyMutation = useMutation({
    mutationFn: async (data: EmergencyRequestData) => {
      const response = await apiRequest("POST", "/api/emergency/request", data);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Emergency Request Sent!",
        description: "Help is on the way. Please stay calm and be patient.",
      });
      onSuccess(data.requestId);
      onClose();
      resetForm();
    },
    onError: (error) => {
      toast({
        title: "Request Failed",
        description: error.message || "Failed to submit emergency request",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({ priority: 'urgent' });
    setIsUsingLocation(false);
  };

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
        setFormData(prev => ({
          ...prev,
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          location: `Lat: ${position.coords.latitude.toFixed(4)}, Lng: ${position.coords.longitude.toFixed(4)}`,
        }));
        setIsUsingLocation(false);
        toast({
          title: "Location Captured",
          description: "Your current location has been set",
        });
      },
      (error) => {
        setIsUsingLocation(false);
        toast({
          title: "Location Error",
          description: "Failed to get your location. Please enter manually.",
          variant: "destructive",
        });
        console.error("Geolocation error:", error);
      }
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.description || !formData.phone || !formData.location) {
      toast({
        title: "Missing Information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    if (!validateIndianPhone(formData.phone)) {
      toast({
        title: "Invalid Phone Number",
        description: "Please enter a valid Indian phone number",
        variant: "destructive",
      });
      return;
    }

    emergencyMutation.mutate(formData as EmergencyRequestData);
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md w-full mx-auto">
        <DialogHeader>
          <div className="text-center mb-4">
            <div className="w-16 h-16 bg-emergency rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="fas fa-exclamation-triangle text-white text-2xl"></i>
            </div>
            <DialogTitle className="text-2xl font-bold text-charcoal mb-2">
              Emergency Request
            </DialogTitle>
            <p className="text-gray-600">Help is on the way. Please provide accurate details.</p>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Emergency Type *
            </label>
            <Select
              value={formData.title || ''}
              onValueChange={(value) => setFormData(prev => ({ ...prev, title: value }))}
            >
              <SelectTrigger data-testid="select-emergency-type">
                <SelectValue placeholder="Select Emergency Type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Medical Emergency">Medical Emergency</SelectItem>
                <SelectItem value="Traffic Accident">Traffic Accident</SelectItem>
                <SelectItem value="Fire Emergency">Fire Emergency</SelectItem>
                <SelectItem value="Natural Disaster">Natural Disaster</SelectItem>
                <SelectItem value="Security Threat">Security Threat</SelectItem>
                <SelectItem value="Mental Health Crisis">Mental Health Crisis</SelectItem>
                <SelectItem value="Other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Phone Number *
            </label>
            <Input
              type="tel"
              placeholder="+91 XXXXX XXXXX"
              value={formData.phone || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
              data-testid="input-phone"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location *
            </label>
            <div className="flex space-x-2 mb-2">
              <Button
                type="button"
                variant="outline"
                onClick={getCurrentLocation}
                disabled={isUsingLocation}
                className="flex-1 text-sm"
                data-testid="button-current-location"
              >
                {isUsingLocation ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-500 mr-2"></div>
                    Getting...
                  </>
                ) : (
                  <>
                    <i className="fas fa-location-arrow mr-1"></i>
                    Use Current
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="flex-1 text-sm"
                data-testid="button-manual-location"
              >
                <i className="fas fa-map-marker-alt mr-1"></i>
                Set Manual
              </Button>
            </div>
            <Input
              type="text"
              placeholder="Enter your location"
              value={formData.location || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, location: e.target.value }))}
              data-testid="input-location"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description *
            </label>
            <Textarea
              placeholder="Briefly describe the emergency situation..."
              rows={3}
              value={formData.description || ''}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              data-testid="textarea-description"
            />
          </div>

          <div className="flex space-x-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="flex-1"
              data-testid="button-cancel"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="flex-1 bg-emergency hover:bg-red-600 text-white font-semibold"
              disabled={emergencyMutation.isPending}
              data-testid="button-send-help"
            >
              {emergencyMutation.isPending ? "Sending..." : "Send Help Request"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
