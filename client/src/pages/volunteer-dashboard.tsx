import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import Header from "@/components/header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import type { EmergencyRequest, VolunteerStatus } from "@shared/schema";
import LiveMap from "@/components/live-map";

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isOnline, setIsOnline] = useState(false);

  // Fetch volunteer status
  const { data: volunteerStatus } = useQuery<VolunteerStatus>({
    queryKey: ["/api/volunteer/status"],
  });

  // Fetch nearby emergency requests
  const { data: nearbyRequests = [] } = useQuery<EmergencyRequest[]>({
    queryKey: ["/api/volunteer/requests/nearby"],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  // Update volunteer status
  const statusMutation = useMutation({
    mutationFn: async (data: { isActive: boolean; currentLat?: number; currentLng?: number }) => {
      const response = await apiRequest("POST", "/api/volunteer/status", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/volunteer/status"] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update status",
        variant: "destructive",
      });
    },
  });

  // Respond to emergency
  const respondMutation = useMutation({
    mutationFn: async (requestId: string) => {
      const response = await apiRequest("POST", "/api/volunteer/respond", { requestId });
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Response Sent!",
        description: "You have successfully responded to the emergency request.",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/volunteer/requests/nearby"] });
    },
    onError: (error) => {
      toast({
        title: "Response Failed",
        description: error.message || "Failed to respond to emergency",
        variant: "destructive",
      });
    },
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

  // Initialize volunteer status from database
  useEffect(() => {
    if (volunteerStatus) {
      setIsOnline(volunteerStatus.isActive || false);
    }
  }, [volunteerStatus]);

  const toggleAvailability = () => {
    const newStatus = !isOnline;
    setIsOnline(newStatus);

    if (newStatus && navigator.geolocation) {
      // Get current location when going online
      navigator.geolocation.getCurrentPosition(
        (position) => {
          console.log('Captured:', position.coords.latitude, position.coords.longitude);
          statusMutation.mutate({
            isActive: newStatus,
            currentLat: position.coords.latitude,
            currentLng: position.coords.longitude,
          });
        },
        (error) => {
          console.error("Geolocation error:", error);
          statusMutation.mutate({ isActive: newStatus });
        }
      );
    } else {
      statusMutation.mutate({ isActive: newStatus });
    }
  };

  const handleRespond = (requestId: string) => {
    respondMutation.mutate(requestId);
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const time = new Date(timestamp);
    const diffMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return "Just now";
    if (diffMinutes < 60) return `${diffMinutes} min ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-emergency text-white';
      case 'high': return 'bg-warning text-white';
      case 'medium': return 'bg-blue-500 text-white';
      default: return 'bg-gray-500 text-white';
    }
  };

  const getPriorityBorder = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'border-red-200 bg-red-50';
      case 'high': return 'border-orange-200 bg-orange-50';
      case 'medium': return 'border-blue-200 bg-blue-50';
      default: return 'border-gray-200 bg-gray-50';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Header />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Status Panel */}
          <div className="lg:w-1/3">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-charcoal">Your Status</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Availability</span>
                  <div className="flex items-center space-x-2">
                    <div className={`w-3 h-3 rounded-full ${isOnline ? 'bg-success' : 'bg-gray-400'}`}></div>
                    <span className={`font-medium ${isOnline ? 'text-success' : 'text-gray-500'}`}>
                      {isOnline ? 'Online' : 'Offline'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Cases Today</span>
                  <span className="font-semibold" data-testid="text-cases-today">0</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Total Cases</span>
                  <span className="font-semibold" data-testid="text-total-cases">0</span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Rating</span>
                  <div className="flex items-center space-x-1">
                    <i className="fas fa-star text-yellow-400"></i>
                    <span className="font-semibold" data-testid="text-rating">5.0</span>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <span className="text-gray-700 font-medium">Active Status</span>
                    <Switch
                      checked={isOnline}
                      onCheckedChange={toggleAvailability}
                      disabled={statusMutation.isPending}
                      data-testid="switch-availability"
                    />
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    Toggle to receive emergency notifications
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Active Requests */}
          <div className="lg:w-2/3">
            <Card>
              <CardHeader>
                <CardTitle className="text-xl font-semibold text-charcoal flex items-center justify-between">
                  Nearby Emergency Requests
                  <Badge variant="secondary" data-testid="badge-request-count">
                    {nearbyRequests.length}
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent>
                {nearbyRequests.length === 0 ? (
                  <div className="text-center py-12">
                    <i className="fas fa-heart text-6xl text-gray-300 mb-4"></i>
                    <p className="text-gray-500 text-lg">No emergency requests nearby</p>
                    <p className="text-sm text-gray-400 mt-2">
                      Your help will be needed when emergencies occur in your area
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {nearbyRequests.map((request) => (
                      <div
                        key={request.id}
                        className={`border rounded-xl p-4 ${getPriorityBorder(request.priority || 'medium')}`}
                        data-testid={`card-request-${request.id}`}
                      >
                        <div className="flex items-start justify-between mb-3">
                          <div>
                            <h4 className="font-semibold text-charcoal">{request.title}</h4>
                            <p className="text-sm text-gray-600">{request.location}</p>
                          </div>
                          <div className="text-right">
                            <div className="text-xs text-gray-500 mb-1">
                              {formatTimeAgo(request.createdAt ? (typeof request.createdAt === 'string' ? request.createdAt : request.createdAt.toISOString()) : new Date().toISOString())}
                            </div>
                            <Badge className={getPriorityColor(request.priority || 'medium')}>
                              {(request.priority || 'medium').toUpperCase()}
                            </Badge>
                          </div>
                        </div>

                        <p className="text-gray-700 text-sm mb-4">{request.description}</p>

                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-2 text-sm text-gray-600">
                            <i className="fas fa-phone"></i>
                            <span>{request.phone}</span>
                          </div>
                          <div className="flex space-x-2">
                            <Button
                              onClick={() => handleRespond(request.id)}
                              disabled={respondMutation.isPending}
                              className={`${
                                (request.priority || 'medium') === 'urgent' 
                                  ? 'bg-emergency hover:bg-red-600' 
                                  : (request.priority || 'medium') === 'high'
                                  ? 'bg-warning hover:bg-yellow-600'
                                  : 'bg-trust hover:bg-blue-600'
                              } text-white text-sm`}
                              data-testid={`button-respond-${request.id}`}
                            >
                              {respondMutation.isPending ? "Responding..." : "Respond"}
                            </Button>
                            <Button 
                              variant="outline"
                              className="text-sm"
                              data-testid={`button-view-location-${request.id}`}
                            >
                              View Location
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
            
          </div>
        </div>
      </div>
      {/* MAP SECTION */}
          <Card>
            <CardHeader>
              <CardTitle className="text-xl font-semibold text-charcoal">
                Emergency Requests Map
              </CardTitle>
            </CardHeader>
            <CardContent>
              {/* Pass nearbyRequests (or emergencyRequests) to your map */}
              <LiveMap emergencyRequests={nearbyRequests} />
              {/* If you want to also show volunteers, pass volunteers={volunteers} */}
            </CardContent>
          </Card>
    </div>

    
  );
}
