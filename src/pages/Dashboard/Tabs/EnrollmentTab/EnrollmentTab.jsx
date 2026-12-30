import React, { useState, useCallback, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../../../../services/axios.js';
import EnrollInSelectedSection from './Components/EnrollInSelectedSection';
import HoldSectionCard from '../HoldSectionCard';
import { Layers } from 'lucide-react';
import { dashStagger } from '../../components/DashboardEffects';

export default function EnrollmentTab({ isActive = true, staffDetails }) {
    const [sections, setSections] = useState([]);
    const [loadingSections, setLoadingSections] = useState(false);
    const [selectedSection, setSelectedSection] = useState(null);

    const sectionCount = sections.length;

    const fetchSections = useCallback(async (signal) => {
        setLoadingSections(true);
        try {
            const response = await api.get('api/teacher/sections', { signal });
            const fetchedSections = Array.isArray(response.data)
                ? response.data
                : (response.data?.sections || []);
            setSections(fetchedSections);
        } catch (error) {
            if (error?.name !== 'CanceledError' && error?.code !== 'ERR_CANCELED') {
                console.error('Failed to load sections:', error);
            }
        } finally {
            setLoadingSections(false);
        }
    }, []);

    useEffect(() => {
        if (!isActive) return;
        const controller = new AbortController();
        fetchSections(controller.signal);
        return () => controller.abort();
    }, [isActive, fetchSections]);

    if (selectedSection) {
        return (
            <EnrollInSelectedSection
                section={selectedSection}
                onClose={() => setSelectedSection(null)}
                onSuccess={() => {
                    setSelectedSection(null);
                    fetchSections();
                }}
            />
        );
    }

    if (loadingSections && sections.length === 0) {
        return (
            <div className="w-full h-full flex items-center justify-center text-[var(--muted)]">
                Loading sections...
            </div>
        );
    }

    if (sectionCount === 0) {
        return (
            <div className="w-full h-full flex items-center justify-center">
                <div className="flex flex-col items-center text-center max-w-sm px-6">
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--accent-line)] bg-[var(--accent-soft)] text-[var(--accent)] shadow-sm">
                        <Layers size={28} />
                    </div>

                    <h1 className="mt-5 text-xl font-semibold text-[var(--fg)]">
                        No sections yet
                    </h1>
                    <p className="mt-2 text-sm text-[var(--muted)]">
                        Create your first section in &apos;Sections&apos; Tab to get started.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className="w-full h-full flex flex-col items-start justify-start">
            <div className="w-full flex items-center justify-between pb-4 border-b border-[var(--line)]">
                <h1 className="text-xl font-semibold tracking-tight text-[var(--fg)]">
                    Select a Section to Enroll Students
                </h1>
                <span className="text-sm font-medium text-[var(--muted)]">
                    Total Sections - {sectionCount}
                </span>
            </div>

            <motion.div
                variants={dashStagger}
                initial="hidden"
                animate="show"
                className="w-full flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-5 pt-6 overflow-y-auto pr-1 items-start content-start"
            >
                {sections.map((section) => (
                    <HoldSectionCard
                        key={section.id ?? section._id ?? section.name}
                        section={section}
                        mode="enroll"
                        actionLabel="Hold to Enroll Students"
                        onOpen={setSelectedSection}
                    />
                ))}
            </motion.div>
        </div>
    );
}