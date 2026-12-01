import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import styles from "./BackButton.module.css";

const BackButton = ({ fallback = "/dashboard" }) => {
  const navigate = useNavigate();
  const location = useLocation();

  const handleBack = () => {
    // If the user has previous navigation history
    if (location.key !== "default") {
      navigate(-1);
    } else {
      // If the page was opened directly
      navigate(fallback);
    }
  };

  return (
    <button type="button" onClick={handleBack} className={styles.backButton}>
      <ArrowLeft size={19} />
      <span>Back</span>
    </button>
  );
};

export default BackButton;
