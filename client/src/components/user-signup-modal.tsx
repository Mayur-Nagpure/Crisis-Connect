// import { useState } from "react";
// import { useToast } from "@/hooks/use-toast";
// import { validateIndianPhone } from "@/lib/phoneValidation";
// import { redirectToAuth } from "@/lib/authUtils";
// import {
//   Dialog,
//   DialogContent,
//   DialogHeader,
//   DialogTitle,
// } from "@/components/ui/dialog";
// import { Button } from "@/components/ui/button";
// import { Input } from "@/components/ui/input";
// import {
//   Select,
//   SelectContent,
//   SelectItem,
//   SelectTrigger,
//   SelectValue,
// } from "@/components/ui/select";

// interface UserSignupModalProps {
//   isOpen: boolean;
//   onClose: () => void;
// }

// interface UserData {
//   phone: string;
//   emergencyType: string;
// }

// export default function UserSignupModal({ isOpen, onClose }: UserSignupModalProps) {
//   const { toast } = useToast();
//   const [formData, setFormData] = useState<UserData>({
//     phone: '',
//     emergencyType: '',
//   });

//   const handleGoogleSignup = () => {
//     if (!validateIndianPhone(formData.phone)) {
//       toast({
//         title: "Invalid Phone Number",
//         description: "Please enter a valid Indian phone number",
//         variant: "destructive",
//       });
//       return;
//     }

//     if (!formData.emergencyType) {
//       toast({
//         title: "Missing Information",
//         description: "Please select an emergency type",
//         variant: "destructive",
//       });
//       return;
//     }

//     // Store user data in sessionStorage for post-auth processing
//     sessionStorage.setItem('userSignupData', JSON.stringify(formData));
    
//     // Redirect to Google OAuth with user type
//     redirectToAuth('user');
//   };

//   return (
//     <Dialog open={isOpen} onOpenChange={onClose}>
//       <DialogContent className="max-w-md w-full mx-auto">
//         <DialogHeader>
//           <div className="text-center mb-4">
//             <div className="w-16 h-16 bg-emergency rounded-full flex items-center justify-center mx-auto mb-6">
//               <i className="fas fa-user-friends text-white text-2xl"></i>
//             </div>
//             <DialogTitle className="text-2xl font-bold text-charcoal mb-4">
//               Need Help?
//             </DialogTitle>
//             <p className="text-gray-600">
//               Register to get priority access to volunteer network and track your requests.
//             </p>
//           </div>
//         </DialogHeader>

//         <form className="space-y-4" onSubmit={(e) => e.preventDefault()}>
//           <div>
//             <Input
//               type="tel"
//               placeholder="Indian Phone Number (+91)"
//               value={formData.phone}
//               onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
//               data-testid="input-user-phone"
//             />
//           </div>

//           <div>
//             <Select
//               value={formData.emergencyType}
//               onValueChange={(value) => setFormData(prev => ({ ...prev, emergencyType: value }))}
//             >
//               <SelectTrigger data-testid="select-user-emergency-type">
//                 <SelectValue placeholder="Select Emergency Type" />
//               </SelectTrigger>
//               <SelectContent>
//                 <SelectItem value="Medical Emergency">Medical Emergency</SelectItem>
//                 <SelectItem value="Accident">Accident</SelectItem>
//                 <SelectItem value="Fire Emergency">Fire Emergency</SelectItem>
//                 <SelectItem value="Natural Disaster">Natural Disaster</SelectItem>
//                 <SelectItem value="Security Threat">Security Threat</SelectItem>
//                 <SelectItem value="Mental Health Crisis">Mental Health Crisis</SelectItem>
//                 <SelectItem value="Other">Other</SelectItem>
//               </SelectContent>
//             </Select>
//           </div>

//           <Button
//             type="button"
//             onClick={handleGoogleSignup}
//             className="w-full bg-emergency hover:bg-red-600 text-white flex items-center justify-center space-x-2"
//             data-testid="button-user-google-signup"
//           >
//             <i className="fab fa-google"></i>
//             <span>Sign Up with Google</span>
//           </Button>
//         </form>
//       </DialogContent>
//     </Dialog>
//   );
// }
