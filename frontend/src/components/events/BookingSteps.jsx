function BookingSteps({ steps = [], currentStep, setCurrentStep }) {
  const safeSteps = Array.isArray(steps) ? steps : [];
  return (
    <div className="steps-card">
      <h3>Booking steps</h3>

      <div className="steps-list">
        {safeSteps.map((step) => (
          <div
            className={`step-item ${currentStep === step.id ? "active" : ""}`}
            key={step.id}
            onClick={() => setCurrentStep?.(step.id)}
          >
            <div className="step-circle">{step.id}</div>
            <span>{step.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default BookingSteps;
