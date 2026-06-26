import React from 'react';
import PageHeader from '../components/PageHeader.jsx';
import EmptyState from '../components/EmptyState.jsx';

const MockPage = ({ title, phase }) => {
  return (
    <div>
      <PageHeader 
        title={title} 
        subtitle="This module is currently in the design backlog."
        breadcrumbs={[{ label: 'Dashboard', path: '/' }, { label: title }]}
      />
      <div className="py-4">
        <EmptyState
          icon="bi-cone-striped"
          title={`${title} Coming Soon`}
          message={`This view is scheduled for implementation in ${phase} of the CareerOS development roadmap.`}
        />
      </div>
    </div>
  );
};

export default MockPage;
