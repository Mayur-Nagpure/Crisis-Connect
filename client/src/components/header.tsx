import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { redirectToAuth } from "@/lib/authUtils";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useToast } from "@/hooks/use-toast";

export default function Header() {
  const { isAuthenticated, user } = useAuth();
  const { toast } = useToast();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await apiRequest("POST", "/api/auth/logout");
      window.location.reload();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to logout",
        variant: "destructive",
      });
    }
  };

  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-2">
            <i className="fas fa-hands-helping text-trust text-2xl"></i>
            <h1 className="text-xl font-bold text-charcoal">CrisisConnect</h1>
          </div>
          
          <nav className="hidden md:flex items-center space-x-6">
            <a href="#home" className="text-gray-600 hover:text-trust transition-colors">
              Home
            </a>
            <a href="#volunteer" className="text-gray-600 hover:text-trust transition-colors">
              Become a Volunteer
            </a>
            <a href="#help" className="text-gray-600 hover:text-trust transition-colors">
              Get Help
            </a>
            <a href="#about" className="text-gray-600 hover:text-trust transition-colors">
              About
            </a>
          </nav>

          <div className="flex items-center space-x-3">
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="relative h-8 w-8 rounded-full">
                    <Avatar className="h-8 w-8">
                      <AvatarImage 
                        src={user.profileImageUrl || ''} 
                        alt={user.name || ''} 
                      />
                      <AvatarFallback className="bg-trust text-white">
                        {user.name?.charAt(0) || 'U'}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent className="w-56" align="end" forceMount>
                  <div className="flex flex-col space-y-1 p-2">
                    <p className="text-sm font-medium">{user.name}</p>
                    <p className="text-xs text-gray-500">{user.email}</p>
                    <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                  </div>
                  <DropdownMenuItem onClick={handleLogout}>
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Button
                onClick={() => redirectToAuth()}
                className="bg-trust text-white hover:bg-blue-600 flex items-center space-x-2"
                data-testid="button-signin"
              >
                <i className="fab fa-google"></i>
                <span className="hidden sm:inline">Sign In</span>
              </Button>
            )}
            
            <button 
              className="md:hidden text-gray-600 hover:text-trust"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              data-testid="button-mobile-menu"
            >
              <i className="fas fa-bars text-xl"></i>
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {isMobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4">
            <nav className="flex flex-col space-y-3">
              <a href="#home" className="text-gray-600 hover:text-trust transition-colors">
                Home
              </a>
              <a href="#volunteer" className="text-gray-600 hover:text-trust transition-colors">
                Become a Volunteer
              </a>
              <a href="#help" className="text-gray-600 hover:text-trust transition-colors">
                Get Help
              </a>
              <a href="#about" className="text-gray-600 hover:text-trust transition-colors">
                About
              </a>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
