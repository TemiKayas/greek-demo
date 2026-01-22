'use client';

import React, { useState, useEffect, useRef } from 'react';
import { submitWorksheet } from '@/app/actions/worksheet';
import { ArrowLeft, Loader2, Send, CheckCircle2 } from 'lucide-react';
import gsap from 'gsap';

type Question = {
  question_text: string;
  type: 'multiple_choice' | 'true_false' | 'short_answer' | 'paragraph';
  options?: string[];
  right_answer: string | null;
};

type WorksheetData = {
  title: string;
  questions: Question[];
};

type StudentWorksheetViewProps = {
  worksheet: {
    id: string;
    title: string;
    filePath: string;
  };
  onBack: () => void;
};

export function StudentWorksheetView({ worksheet, onBack }: StudentWorksheetViewProps) {
  const [worksheetData, setWorksheetData] = useState<WorksheetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const questionsRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function fetchWorksheet() {
      setLoading(true);
      try {
        const response = await fetch(worksheet.filePath);
        const data = await response.json();
        setWorksheetData(data);
      } catch (error) {
        console.error('Failed to fetch worksheet:', error);
      }
      setLoading(false);
    }
    fetchWorksheet();
  }, [worksheet.filePath]);

  // Animate questions on load
  useEffect(() => {
    if (!loading && questionsRef.current) {
      const questions = questionsRef.current.querySelectorAll('.question-card');
      gsap.fromTo(questions,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.1, ease: 'power2.out' }
      );
    }
  }, [loading, worksheetData]);

  // Animate container on mount
  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(containerRef.current,
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }
  }, []);

  function handleAnswerChange(questionIndex: number, answer: string) {
    setAnswers(prev => ({ ...prev, [questionIndex]: answer }));
  }

  async function handleSubmit() {
    setSubmitting(true);
    const result = await submitWorksheet(worksheet.id, answers);
    setSubmitting(false);

    if (result.success) {
      alert('Worksheet submitted successfully!');
      onBack();
    } else {
      alert(`Submission failed: ${result.error}`);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-16">
        <Loader2 className="w-8 h-8 text-primary animate-spin" />
      </div>
    );
  }

  if (!worksheetData) {
    return (
      <div className="p-6">
        <div className="bg-red-50 border border-red-200 rounded-xl p-6 text-center">
          <p className="text-red-700 font-medium">Failed to load worksheet. Please try again.</p>
          <button onClick={onBack} className="mt-4 text-sm text-red-600 hover:text-red-800 underline">
            Go back
          </button>
        </div>
      </div>
    );
  }

  const answeredCount = Object.keys(answers).length;
  const totalQuestions = worksheetData.questions.length;
  const progressPercent = (answeredCount / totalQuestions) * 100;

  return (
    <div ref={containerRef} className="p-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-xl border border-neutral-200 shadow-sm mb-6">
          <div className="p-5 border-b border-neutral-100">
            <button
              onClick={onBack}
              className="flex items-center gap-2 text-sm text-neutral-500 hover:text-neutral-900 transition-colors mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Worksheets
            </button>
            <h1 className="text-xl font-semibold text-neutral-900">{worksheetData.title}</h1>
            <p className="text-sm text-neutral-500 mt-1">{totalQuestions} questions</p>
          </div>
          {/* Progress bar */}
          <div className="px-5 py-3 bg-neutral-50 rounded-b-xl">
            <div className="flex items-center justify-between text-sm mb-2">
              <span className="text-neutral-600">Progress</span>
              <span className="font-medium text-neutral-900">{answeredCount} of {totalQuestions} answered</span>
            </div>
            <div className="h-2 bg-neutral-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary rounded-full transition-all duration-300"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </div>

        {/* Questions */}
        <div ref={questionsRef} className="space-y-4">
          {worksheetData.questions.map((q, index) => {
            const isAnswered = answers[index] !== undefined;
            return (
              <div
                key={index}
                className={`question-card bg-white rounded-xl border shadow-sm transition-all duration-200 opacity-0 ${
                  isAnswered ? 'border-primary/30 bg-primary/5' : 'border-neutral-200'
                }`}
              >
                <div className="p-5">
                  <div className="flex items-start gap-3 mb-4">
                    <span className={`flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center text-sm font-medium ${
                      isAnswered ? 'bg-primary text-white' : 'bg-neutral-100 text-neutral-600'
                    }`}>
                      {isAnswered ? <CheckCircle2 className="w-4 h-4" /> : index + 1}
                    </span>
                    <p className="font-medium text-neutral-900 leading-relaxed">{q.question_text}</p>
                  </div>

                  {q.type === 'multiple_choice' && q.options && (
                    <div className="space-y-2 ml-10">
                      {q.options.map((option, i) => (
                        <label
                          key={i}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all ${
                            answers[index] === option
                              ? 'border-primary bg-primary/5'
                              : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${index}`}
                            value={option}
                            checked={answers[index] === option}
                            onChange={(e) => handleAnswerChange(index, e.target.value)}
                            className="w-4 h-4 text-primary focus:ring-primary"
                          />
                          <span className="text-neutral-700">{option}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.type === 'true_false' && (
                    <div className="flex gap-3 ml-10">
                      {['True', 'False'].map((option) => (
                        <label
                          key={option}
                          className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-lg border cursor-pointer transition-all ${
                            answers[index] === option
                              ? option === 'True' ? 'border-green-500 bg-green-50 text-green-700' : 'border-red-500 bg-red-50 text-red-700'
                              : 'border-neutral-200 hover:border-neutral-300 hover:bg-neutral-50 text-neutral-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`question-${index}`}
                            value={option}
                            checked={answers[index] === option}
                            onChange={(e) => handleAnswerChange(index, e.target.value)}
                            className="sr-only"
                          />
                          <span className="font-medium">{option}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  {q.type === 'short_answer' && (
                    <div className="ml-10">
                      <input
                        type="text"
                        placeholder="Type your answer..."
                        value={answers[index] || ''}
                        onChange={(e) => handleAnswerChange(index, e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all text-neutral-900 placeholder:text-neutral-400"
                      />
                    </div>
                  )}

                  {q.type === 'paragraph' && (
                    <div className="ml-10">
                      <textarea
                        placeholder="Write your response..."
                        value={answers[index] || ''}
                        onChange={(e) => handleAnswerChange(index, e.target.value)}
                        rows={4}
                        className="w-full px-4 py-3 rounded-lg border border-neutral-200 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all resize-none text-neutral-900 placeholder:text-neutral-400"
                      />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Submit */}
        <div className="mt-6 bg-white rounded-xl border border-neutral-200 shadow-sm p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-neutral-600">
                {answeredCount === totalQuestions
                  ? 'All questions answered!'
                  : `${totalQuestions - answeredCount} question${totalQuestions - answeredCount !== 1 ? 's' : ''} remaining`
                }
              </p>
            </div>
            <button
              onClick={handleSubmit}
              disabled={submitting || answeredCount === 0}
              className={`flex items-center gap-2 px-6 py-2.5 rounded-lg font-medium transition-all ${
                submitting || answeredCount === 0
                  ? 'bg-neutral-100 text-neutral-400 cursor-not-allowed'
                  : 'bg-primary text-white hover:bg-primary/90'
              }`}
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Submit Worksheet
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
