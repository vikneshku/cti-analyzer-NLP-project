import { useNavigate } from "react-router-dom";
import { Compass } from "lucide-react";
import { EmptyState } from "../components/UI";

export default function NotFound() {
  const navigate = useNavigate();
  return (
    <EmptyState
      icon={Compass}
      title="Page not found"
      description="The screen you're looking for doesn't exist."
      action={<button onClick={() => navigate("/")} className="btn-primary mt-2">Back to Dashboard</button>}
    />
  );
}
