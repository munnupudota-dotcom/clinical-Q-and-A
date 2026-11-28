// src/components/Timeline/Timeline.jsx
import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  FaCalendar, 
  FaStethoscope, 
  FaPills, 
  FaFlask, 
  FaFileMedical,
  FaChevronDown,
  FaChevronUp,
  FaSearch
} from 'react-icons/fa';
import { format, parseISO, differenceInDays } from 'date-fns';
import styles from './Timeline.module.css';

const Timeline = ({ events, onEventClick, isLoading = false }) => {
  const [expandedEvent, setExpandedEvent] = useState(null);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const timelineRef = useRef(null);

  const getEventIcon = (type) => {
    const icons = {
      diagnosis: <FaStethoscope />,
      medication: <FaPills />,
      lab: <FaFlask />,
      procedure: <FaFileMedical />,
      visit: <FaCalendar />,
      default: <FaCalendar />
    };
    return icons[type] || icons.default;
  };

  const getEventColor = (type) => {
    const colors = {
      diagnosis: '#dc2626',
      medication: '#2563eb',
      lab: '#7c3aed',
      procedure: '#059669',
      visit: '#d97706',
      default: '#6b7280'
    };
    return colors[type] || colors.default;
  };

  const getEventTypeLabel = (type) => {
    const labels = {
      diagnosis: 'Diagnosis',
      medication: 'Medication',
      lab: 'Lab Result',
      procedure: 'Procedure',
      visit: 'Visit',
      default: 'Event'
    };
    return labels[type] || labels.default;
  };

  const filterEvents = (events) => {
    return events.filter(event => {
      const matchesFilter = filter === 'all' || event.type === filter;
      const matchesSearch = !searchTerm || 
        event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.description?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        event.details?.some(d => d.toLowerCase().includes(searchTerm.toLowerCase()));
      return matchesFilter && matchesSearch;
    });
  };

  const sortedEvents = [...(events || [])].sort((a, b) => 
    new Date(b.date) - new Date(a.date)
  );

  const filteredEvents = filterEvents(sortedEvents);

  const groupedEvents = filteredEvents.reduce((groups, event) => {
    const year = format(parseISO(event.date), 'yyyy');
    if (!groups[year]) groups[year] = [];
    groups[year].push(event);
    return groups;
  }, {});

  const years = Object.keys(groupedEvents).sort((a, b) => b - a);

  const handleEventClick = (event) => {
    setExpandedEvent(expandedEvent === event.id ? null : event.id);
    if (onEventClick) onEventClick(event);
  };

  const filterOptions = [
    { value: 'all', label: 'All Events' },
    { value: 'diagnosis', label: 'Diagnoses' },
    { value: 'medication', label: 'Medications' },
    { value: 'lab', label: 'Lab Results' },
    { value: 'procedure', label: 'Procedures' },
    { value: 'visit', label: 'Visits' }
  ];

  if (isLoading) {
    return (
      <div className={styles.loading}>
        <div className={styles.loadingSpinner}></div>
        <p>Loading timeline...</p>
      </div>
    );
  }

  if (!events || events.length === 0) {
    return (
      <div className={styles.emptyState}>
        <FaCalendar className={styles.emptyIcon} />
        <h3>No Timeline Events</h3>
        <p>Upload patient records to build the medical timeline</p>
      </div>
    );
  }

  return (
    <div className={styles.timelineContainer} ref={timelineRef}>
      <div className={styles.header}>
        <h3>Patient Timeline</h3>
        <div className={styles.controls}>
          <div className={styles.filterGroup}>
            {filterOptions.map(option => (
              <button
                key={option.value}
                className={`${styles.filterButton} ${filter === option.value ? styles.active : ''}`}
                onClick={() => setFilter(option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div className={styles.searchWrapper}>
            <FaSearch className={styles.searchIcon} />
            <input
              type="text"
              placeholder="Search events..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
          </div>
        </div>
      </div>

      <div className={styles.timeline}>
        {years.map((year) => (
          <div key={year} className={styles.yearGroup}>
            <div className={styles.yearHeader}>
              <span className={styles.yearLabel}>{year}</span>
              <span className={styles.yearCount}>
                {groupedEvents[year].length} events
              </span>
            </div>

            <div className={styles.events}>
              {groupedEvents[year].map((event, index) => (
                <motion.div
                  key={event.id || index}
                  className={styles.eventWrapper}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <div className={styles.eventConnector}>
                    <div 
                      className={styles.eventDot}
                      style={{ background: getEventColor(event.type) }}
                    />
                    {index < groupedEvents[year].length - 1 && (
                      <div className={styles.eventLine} />
                    )}
                  </div>

                  <div 
                    className={`${styles.eventCard} ${expandedEvent === event.id ? styles.expanded : ''}`}
                    onClick={() => handleEventClick(event)}
                  >
                    <div className={styles.eventHeader}>
                      <div className={styles.eventIcon} style={{ color: getEventColor(event.type) }}>
                        {getEventIcon(event.type)}
                      </div>
                      <div className={styles.eventInfo}>
                        <div className={styles.eventTitle}>
                          {event.title}
                          <span className={styles.eventType}>
                            {getEventTypeLabel(event.type)}
                          </span>
                        </div>
                        <div className={styles.eventMeta}>
                          <span className={styles.eventDate}>
                            {format(parseISO(event.date), 'MMM d, yyyy')}
                          </span>
                          {event.location && (
                            <span className={styles.eventLocation}>
                              • {event.location}
                            </span>
                          )}
                          {event.provider && (
                            <span className={styles.eventProvider}>
                              • {event.provider}
                            </span>
                          )}
                        </div>
                      </div>
                      <button className={styles.expandButton}>
                        {expandedEvent === event.id ? <FaChevronUp /> : <FaChevronDown />}
                      </button>
                    </div>

                    {event.description && (
                      <div className={styles.eventDescription}>
                        {event.description}
                      </div>
                    )}

                    <AnimatePresence>
                      {expandedEvent === event.id && (
                        <motion.div
                          className={styles.eventDetails}
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                        >
                          {event.details && event.details.length > 0 && (
                            <div className={styles.detailsSection}>
                              <h4>Details</h4>
                              <ul>
                                {event.details.map((detail, idx) => (
                                  <li key={idx}>{detail}</li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {event.medications && event.medications.length > 0 && (
                            <div className={styles.detailsSection}>
                              <h4>Medications</h4>
                              <ul>
                                {event.medications.map((med, idx) => (
                                  <li key={idx}>
                                    {med.name} - {med.dosage} ({med.frequency})
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {event.labResults && event.labResults.length > 0 && (
                            <div className={styles.detailsSection}>
                              <h4>Lab Results</h4>
                              <ul>
                                {event.labResults.map((lab, idx) => (
                                  <li key={idx}>
                                    {lab.test}: {lab.value} {lab.unit} 
                                    {lab.referenceRange && ` (Reference: ${lab.referenceRange})`}
                                    {lab.abnormal && (
                                      <span className={styles.abnormal}>⚠️ Abnormal</span>
                                    )}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}

                          {event.documents && event.documents.length > 0 && (
                            <div className={styles.detailsSection}>
                              <h4>Related Documents</h4>
                              <ul>
                                {event.documents.map((doc, idx) => (
                                  <li key={idx}>
                                    <FaFileMedical className={styles.docIcon} />
                                    {doc.name} 
                                    {doc.page && ` (Page ${doc.page})`}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className={styles.footer}>
        <span className={styles.totalEvents}>
          Total Events: {filteredEvents.length}
        </span>
        <span className={styles.timespan}>
          {filteredEvents.length > 0 && (
            <>
              {format(parseISO(sortedEvents[sortedEvents.length - 1].date), 'MMM d, yyyy')} - 
              {format(parseISO(sortedEvents[0].date), 'MMM d, yyyy')}
              <span className={styles.duration}>
                ({differenceInDays(
                  parseISO(sortedEvents[0].date),
                  parseISO(sortedEvents[sortedEvents.length - 1].date)
                )} days)
              </span>
            </>
          )}
        </span>
      </div>
    </div>
  );
};

export default Timeline;