// Compact UI Components with Tailwind CSS

import React from 'react';

// Compact Header Component
export const CompactHeader = ({ 
  zohoDomain, 
  showDomainSettings, 
  setShowDomainSettings,
  saveZohoDomain,
  zohoOrgId,
  handleDetectOrgId,
  sessions,
  createdLeadsCount,
  recycleBinCount 
}) => {
  const totalLeads = Object.values(sessions).reduce((total, session) => 
    total + session.leads.filter(l => !l.deleted).length, 0
  );

  return (
    <header className="bg-white border-b border-gray-200 flex-shrink-0">
      <div className="flex items-center justify-between px-3 py-2 gap-2">
        {/* Title */}
        <h1 className="text-sm font-semibold text-gray-900 whitespace-nowrap">
          Lead Management
        </h1>
        
        {/* Actions & Stats */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Domain Selector */}
          <div className="relative">
            <button 
              className="px-2 py-1 text-xs font-medium bg-gray-50 border border-gray-300 rounded hover:bg-gray-100 transition-colors flex items-center gap-1"
              onClick={() => setShowDomainSettings(!showDomainSettings)}
              title="Change Zoho CRM Domain"
            >
              🌐 <span className="hidden sm:inline text-xxs">{zohoDomain}</span>
            </button>
            {showDomainSettings && (
              <div className="absolute top-full right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-[160px]">
                <div className="py-0.5">
                  {[
                    { code: '🇮🇳', domain: 'crm.zoho.in', label: 'India' },
                    { code: '🇺🇸', domain: 'crm.zoho.com', label: 'US' },
                    { code: '🇪🇺', domain: 'crm.zoho.eu', label: 'Europe' }
                  ].map(({ code, domain, label }) => (
                    <button 
                      key={domain}
                      className={`w-full px-3 py-1.5 text-xs text-left hover:bg-gray-50 transition-colors flex items-center gap-2 ${
                        zohoDomain === domain ? 'bg-primary-50 text-primary-700 font-medium' : 'text-gray-700'
                      }`}
                      onClick={() => {
                        saveZohoDomain(domain);
                        setShowDomainSettings(false);
                      }}
                    >
                      {code} {label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
          
          {/* Setup Org ID Button */}
          {!zohoOrgId && (
            <button 
              className="px-2 py-1 text-xs font-medium bg-warning-50 border border-warning-300 text-warning-700 rounded hover:bg-warning-100 transition-colors flex items-center gap-1"
              onClick={handleDetectOrgId}
              title="Detect your Zoho org ID"
            >
              ⚙️ <span className="hidden sm:inline">Setup</span>
            </button>
          )}
          
          {/* Compact Stats */}
          <div className="flex items-center gap-1">
            <StatBadge label="Sessions" value={Object.keys(sessions).length} variant="gray" />
            <StatBadge label="Leads" value={totalLeads} variant="gray" />
            <StatBadge label="CRM" value={createdLeadsCount} variant="success" />
            {recycleBinCount > 0 && (
              <StatBadge label="Bin" value={recycleBinCount} variant="warning" />
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

// Compact Stat Badge
export const StatBadge = ({ label, value, variant = 'gray' }) => {
  const variants = {
    gray: 'bg-gray-50 border-gray-200 text-gray-600',
    success: 'bg-success-50 border-success-200 text-success-600',
    warning: 'bg-warning-50 border-warning-200 text-warning-600',
    danger: 'bg-danger-50 border-danger-200 text-danger-600',
  };

  return (
    <div className={`px-2 py-0.5 border rounded flex flex-col items-center min-w-[48px] ${variants[variant]}`}>
      <div className="text-xxs uppercase tracking-wide font-medium opacity-75">{label}</div>
      <div className="text-xs font-bold">{value}</div>
    </div>
  );
};

// Compact Tab Navigation
export const CompactTabs = ({ activeTab, setActiveTab, counts = {} }) => {
  const tabs = [
    { id: 'all-leads', label: 'All', icon: '📊', count: counts.allLeads },
    { id: 'by-session', label: 'Sessions', icon: '📁', count: counts.sessions },
    { id: 'created', label: 'Created', icon: '✅', count: counts.created },
    { id: 'recycle-bin', label: 'Bin', icon: '🗑️', count: counts.bin, variant: 'warning' },
    { id: 'ai-chat', label: 'Chat', icon: '💬' },
    { id: 'ai-features', label: 'AI', icon: '🧠' },
    { id: 'settings', label: 'Settings', icon: '⚙️' },
    { id: 'about', label: 'About', icon: 'ℹ️' },
  ];

  return (
    <div className="bg-white border-b border-gray-200 overflow-x-auto">
      <div className="flex items-center gap-0.5 px-2 py-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`relative px-2.5 py-1.5 rounded text-xs font-medium transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTab === tab.id
                ? 'bg-primary-50 text-primary-700 shadow-sm'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <span className="text-sm">{tab.icon}</span>
            <span className="hidden sm:inline">{tab.label}</span>
            {tab.count !== undefined && tab.count > 0 && (
              <span className={`px-1 py-0.5 rounded text-xxs font-bold ${
                tab.variant === 'warning' 
                  ? 'bg-warning-100 text-warning-700'
                  : 'bg-gray-200 text-gray-700'
              }`}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

// Compact Section Header
export const SectionHeader = ({ icon, title, subtitle, action }) => {
  return (
    <div className="flex items-center justify-between mb-3">
      <div>
        <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
          {icon && <span className="text-base">{icon}</span>}
          {title}
        </h3>
        {subtitle && <p className="text-xs text-gray-500 mt-0.5">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
};

// Compact Button Component
export const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'sm', 
  icon, 
  disabled, 
  onClick,
  className = '',
  ...props 
}) => {
  const variants = {
    primary: 'bg-primary-600 text-white hover:bg-primary-700 border-transparent',
    secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-300',
    success: 'bg-success-500 text-white hover:bg-success-600 border-transparent',
    danger: 'bg-danger-500 text-white hover:bg-danger-600 border-transparent',
    warning: 'bg-warning-500 text-white hover:bg-warning-600 border-transparent',
    ghost: 'bg-transparent text-gray-700 hover:bg-gray-100 border-gray-300',
  };

  const sizes = {
    xs: 'px-2 py-1 text-xxs',
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3 py-2 text-sm',
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        ${variants[variant]} 
        ${sizes[size]} 
        font-medium rounded border transition-colors
        disabled:opacity-50 disabled:cursor-not-allowed
        flex items-center gap-1.5 whitespace-nowrap
        ${className}
      `}
      {...props}
    >
      {icon && <span>{icon}</span>}
      {children}
    </button>
  );
};

// Compact Card Component
export const Card = ({ children, className = '', padding = 'normal' }) => {
  const paddings = {
    none: '',
    sm: 'p-2',
    normal: 'p-3',
    lg: 'p-4',
  };

  return (
    <div className={`bg-white border border-gray-200 rounded-lg ${paddings[padding]} ${className}`}>
      {children}
    </div>
  );
};

// Empty State Component
export const EmptyState = ({ icon, title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
      {icon && <div className="text-4xl opacity-40 mb-3">{icon}</div>}
      <h3 className="text-sm font-medium text-gray-900 mb-1">{title}</h3>
      {description && <p className="text-xs text-gray-500 mb-4">{description}</p>}
      {action}
    </div>
  );
};

// Loading Spinner
export const LoadingSpinner = ({ size = 'md' }) => {
  const sizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
  };

  return (
    <div className={`${sizes[size]} border-2 border-gray-200 border-t-primary-600 rounded-full animate-spin`} />
  );
};

// Badge Component
export const Badge = ({ children, variant = 'gray', size = 'sm' }) => {
  const variants = {
    gray: 'bg-gray-100 text-gray-700',
    primary: 'bg-primary-100 text-primary-700',
    success: 'bg-success-100 text-success-700',
    danger: 'bg-danger-100 text-danger-700',
    warning: 'bg-warning-100 text-warning-700',
  };

  const sizes = {
    xs: 'px-1.5 py-0.5 text-xxs',
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-sm',
  };

  return (
    <span className={`inline-flex items-center font-medium rounded-full ${variants[variant]} ${sizes[size]}`}>
      {children}
    </span>
  );
};

// Input Component
export const Input = ({ label, helper, error, className = '', ...props }) => {
  return (
    <div className="space-y-1">
      {label && (
        <label className="block text-xs font-medium text-gray-700">
          {label}
        </label>
      )}
      <input
        className={`
          w-full px-2.5 py-1.5 text-sm
          border border-gray-300 rounded
          focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent
          disabled:bg-gray-50 disabled:text-gray-500
          ${error ? 'border-danger-500' : ''}
          ${className}
        `}
        {...props}
      />
      {helper && !error && (
        <p className="text-xxs text-gray-500">{helper}</p>
      )}
      {error && (
        <p className="text-xxs text-danger-600">{error}</p>
      )}
    </div>
  );
};
