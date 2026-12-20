import React from 'react';

type PlanCounterProps = {
  limit: number | null;
  current: number;
};

export const PlanCounter: React.FC<PlanCounterProps> = ({ limit, current }) => {
  const isFreePlan = limit !== null;
  const isLimitReached = isFreePlan && current >= limit;

  return (
    <div>
      <p>Plan: {isFreePlan ? 'Free' : 'Premium'}</p>
      {isFreePlan && (
        <p>
          {current}/{limit} plans used
          {isLimitReached && ' - Limit reached!'}
        </p>
      )}
    </div>
  );
};
