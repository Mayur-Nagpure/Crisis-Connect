import { useEffect, useRef } from "react";
import { useQuery } from "@tanstack/react-query";
import L from "leaflet";
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});
// Define types for Leaflet (since we're not importing it as a module)
declare global {
  interface Window {
    L: any;
  }
}
export default function LiveMap() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<any>(null);
  // Fetch active volunteers for map markers
  const { data: volunteers = [] } = useQuery({
    queryKey: ["/api/map/volunteers"],
    refetchInterval: 10000, // Refresh every 10 seconds
  });
  // Fetch active emergency requests
  const { data: emergencyRequests = [] } = useQuery({
    queryKey: ["/api/emergency/active"],
    refetchInterval: 5000, // Refresh every 5 seconds for more urgent updates
  });
  useEffect(() => {
    // Initialize map only once
    if (!mapRef.current || mapInstance.current || typeof window.L === 'undefined') return;
    const map = window.L.map(mapRef.current).setView([22.9734, 78.6569], 5); // India center and zoom for whole country

    window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(map);
    mapInstance.current = map;
    return () => {
      if (mapInstance.current) {
        mapInstance.current.remove();
        mapInstance.current = null;
      }
    };
  }, []);
  useEffect(() => {
    if (!mapInstance.current || typeof window.L === 'undefined') return;
    // Clear existing markers
    mapInstance.current.eachLayer((layer: any) => {
      if (layer instanceof window.L.Marker) {
        mapInstance.current.removeLayer(layer);
      }
    });
    // Add volunteer markers
    (volunteers as any[]).forEach((volunteer: any) => {
      if (volunteer.lat && volunteer.lng) {
        const volunteerIcon = window.L.divIcon({
          html: '<i class="fas fa-user-shield text-trust"></i>',
          iconSize: [20, 20],
          className: 'volunteer-marker'
        });
        window.L.marker([parseFloat(volunteer.lat), parseFloat(volunteer.lng)], {
          icon: volunteerIcon
        })
          .bindPopup(`
            <div class="p-2">
              <strong>Volunteer: ${volunteer.name || 'Anonymous'}</strong><br>
              <span class="text-sm text-gray-600">Available for assistance</span>
            </div>
          `)
          .addTo(mapInstance.current);
      }
    });
    // Add emergency request markers
    (emergencyRequests as any[]).forEach((request: any) => {
  if (request.latitude && request.longitude) {
    const emergencyIcon = window.L.divIcon({
      html: '<i class="fas fa-exclamation-triangle text-emergency animate-pulse"></i>',
      iconSize: [20, 20],
      className: 'emergency-marker',
    });

    const marker = window.L.marker([parseFloat(request.latitude), parseFloat(request.longitude)], {
      icon: emergencyIcon,
    })
      .bindPopup(`
        <div class="p-2">
          <strong class="text-emergency">${request.title}</strong><br>
          <span class="text-sm text-gray-600">${request.location}</span><br>
          <span class="text-xs text-gray-500">${new Date(request.createdAt).toLocaleTimeString()}</span>
        </div>
      `)
      .addTo(mapInstance.current);

    marker.openPopup();  // THIS MAKES THE POPUP VISIBLE IMMEDIATELY
  }
});

  }, [volunteers, emergencyRequests]);
  return (
    <section className="bg-gray-50 py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-charcoal mb-4">Live Response Network</h2>
          <p className="text-gray-600 text-lg max-w-2xl mx-auto">
            See real-time locations of available volunteers and active emergency requests in your area.
          </p>
        </div>
        <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
          <div 
            ref={mapRef}
            className="h-96 md:h-[500px]"
            data-testid="live-map"
          >
            {/* Fallback content while map loads */}
            <div className="h-full bg-gradient-to-br from-blue-100 to-green-100 flex items-center justify-center">
              <div className="text-center">
                <i className="fas fa-map-marked-alt text-6xl text-trust mb-4"></i>
                <p className="text-gray-600 text-lg">Interactive Map Loading...</p>
                <p className="text-sm text-gray-500 mt-2">Showing volunteers and emergency requests</p>
              </div>
            </div>
          </div>
          <div className="p-6 border-t border-gray-200 bg-gray-50">
            <div className="flex flex-wrap gap-4 justify-center">
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-trust rounded-full"></div>
                <span className="text-sm text-gray-600">Available Volunteers</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-emergency rounded-full"></div>
                <span className="text-sm text-gray-600">Active Emergencies</span>
              </div>
              <div className="flex items-center space-x-2">
                <div className="w-4 h-4 bg-success rounded-full"></div>
                <span className="text-sm text-gray-600">Resolved Cases</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}