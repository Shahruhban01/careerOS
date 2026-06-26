import React from 'react';

const SkeletonLoader = ({ lines = 3 }) => {
  return (
    <div className="w-100 p-2">
      {Array.from({ length: lines }).map((_, index) => (
        <div key={index} className="skeleton-line" style={{ width: index === lines - 1 ? '60%' : '100%' }}></div>
      ))}
    </div>
  );
};

export default SkeletonLoader;
