export type Json =
  string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1";
  };
  public: {
    Tables: {
      activities: {
        Row: {
          allow_resubmission: boolean;
          archived_at: string | null;
          challenge_prompt: string;
          created_at: string;
          description: string;
          difficulty: string;
          environment_notes: string;
          estimated_minutes: number | null;
          evaluation_criteria: NonNullable<Json>;
          id: string;
          is_mandatory: boolean;
          learning_objectives: NonNullable<Json>;
          prerequisites_notes: NonNullable<Json>;
          procedure_steps: NonNullable<Json>;
          published_at: string | null;
          required_evidences: NonNullable<Json>;
          scenario: string;
          slug: string;
          sort_order: number;
          status: string;
          submission_instructions: string;
          title: string;
          tools_required: NonNullable<Json>;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          allow_resubmission?: boolean;
          archived_at?: string | null;
          challenge_prompt?: string;
          created_at?: string;
          description?: string;
          difficulty?: string;
          environment_notes?: string;
          estimated_minutes?: number | null;
          evaluation_criteria?: NonNullable<Json>;
          id?: string;
          is_mandatory?: boolean;
          learning_objectives?: NonNullable<Json>;
          prerequisites_notes?: NonNullable<Json>;
          procedure_steps?: NonNullable<Json>;
          published_at?: string | null;
          required_evidences?: NonNullable<Json>;
          scenario?: string;
          slug: string;
          sort_order?: number;
          status?: string;
          submission_instructions?: string;
          title: string;
          tools_required?: NonNullable<Json>;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          allow_resubmission?: boolean;
          archived_at?: string | null;
          challenge_prompt?: string;
          created_at?: string;
          description?: string;
          difficulty?: string;
          environment_notes?: string;
          estimated_minutes?: number | null;
          evaluation_criteria?: NonNullable<Json>;
          id?: string;
          is_mandatory?: boolean;
          learning_objectives?: NonNullable<Json>;
          prerequisites_notes?: NonNullable<Json>;
          procedure_steps?: NonNullable<Json>;
          published_at?: string | null;
          required_evidences?: NonNullable<Json>;
          scenario?: string;
          slug?: string;
          sort_order?: number;
          status?: string;
          submission_instructions?: string;
          title?: string;
          tools_required?: NonNullable<Json>;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activities_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activities_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      activity_submissions: {
        Row: {
          activity_id: string;
          checklist_confirmations: NonNullable<Json>;
          created_at: string;
          evaluator_feedback: string;
          evidence_files: NonNullable<Json>;
          id: string;
          response_markdown: string;
          reviewed_at: string | null;
          status: string;
          submission_number: number;
          submitted_at: string;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_id: string;
          checklist_confirmations?: NonNullable<Json>;
          created_at?: string;
          evaluator_feedback?: string;
          evidence_files?: NonNullable<Json>;
          id?: string;
          response_markdown?: string;
          reviewed_at?: string | null;
          status?: string;
          submission_number?: number;
          submitted_at?: string;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          activity_id?: string;
          checklist_confirmations?: NonNullable<Json>;
          created_at?: string;
          evaluator_feedback?: string;
          evidence_files?: NonNullable<Json>;
          id?: string;
          response_markdown?: string;
          reviewed_at?: string | null;
          status?: string;
          submission_number?: number;
          submitted_at?: string;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "activity_submissions_activity_id_fkey";
            columns: ["activity_id"];
            isOneToOne: false;
            referencedRelation: "activities";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_submissions_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "activity_submissions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      assessment_attempts: {
        Row: {
          assessment_id: string;
          attempt_number: number;
          correct_count: number;
          created_at: string;
          duration_seconds: number | null;
          earned_points: number;
          feedback_summary: string;
          id: string;
          max_points: number;
          passed: boolean;
          passing_score_percent: number;
          score_percent: number;
          started_at: string;
          status: string;
          submitted_at: string | null;
          topic_id: string;
          total_questions: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          assessment_id: string;
          attempt_number?: number;
          correct_count?: number;
          created_at?: string;
          duration_seconds?: number | null;
          earned_points?: number;
          feedback_summary?: string;
          id?: string;
          max_points?: number;
          passed?: boolean;
          passing_score_percent?: number;
          score_percent?: number;
          started_at?: string;
          status?: string;
          submitted_at?: string | null;
          topic_id: string;
          total_questions?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          assessment_id?: string;
          attempt_number?: number;
          correct_count?: number;
          created_at?: string;
          duration_seconds?: number | null;
          earned_points?: number;
          feedback_summary?: string;
          id?: string;
          max_points?: number;
          passed?: boolean;
          passing_score_percent?: number;
          score_percent?: number;
          started_at?: string;
          status?: string;
          submitted_at?: string | null;
          topic_id?: string;
          total_questions?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assessment_attempts_assessment_id_fkey";
            columns: ["assessment_id"];
            isOneToOne: false;
            referencedRelation: "assessments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assessment_attempts_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assessment_attempts_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      assessments: {
        Row: {
          archived_at: string | null;
          created_at: string;
          description: string;
          estimated_minutes: number | null;
          id: string;
          instructions: string;
          is_mandatory: boolean;
          passing_score_percent: number;
          published_at: string | null;
          slug: string;
          status: string;
          title: string;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          description?: string;
          estimated_minutes?: number | null;
          id?: string;
          instructions?: string;
          is_mandatory?: boolean;
          passing_score_percent?: number;
          published_at?: string | null;
          slug: string;
          status?: string;
          title: string;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          description?: string;
          estimated_minutes?: number | null;
          id?: string;
          instructions?: string;
          is_mandatory?: boolean;
          passing_score_percent?: number;
          published_at?: string | null;
          slug?: string;
          status?: string;
          title?: string;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "assessments_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "assessments_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      attempt_answers: {
        Row: {
          attempt_id: string;
          created_at: string;
          id: string;
          is_correct: boolean;
          points_awarded: number;
          question_id: string;
          selected_option_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          attempt_id: string;
          created_at?: string;
          id?: string;
          is_correct?: boolean;
          points_awarded?: number;
          question_id: string;
          selected_option_id: string;
          user_id: string;
        };
        Update: {
          attempt_id?: string;
          created_at?: string;
          id?: string;
          is_correct?: boolean;
          points_awarded?: number;
          question_id?: string;
          selected_option_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "attempt_answers_attempt_id_fkey";
            columns: ["attempt_id"];
            isOneToOne: false;
            referencedRelation: "assessment_attempts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attempt_answers_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attempt_answers_selected_option_id_fkey";
            columns: ["selected_option_id"];
            isOneToOne: false;
            referencedRelation: "question_options";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "attempt_answers_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_progress: {
        Row: {
          completed: boolean;
          completed_at: string | null;
          created_at: string;
          id: string;
          lesson_id: string;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          lesson_id: string;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          completed?: boolean;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          lesson_id?: string;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_progress_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: false;
            referencedRelation: "topic_lessons";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_progress_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "lesson_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      modules: {
        Row: {
          archived_at: string | null;
          code: string;
          created_at: string;
          description: string;
          id: string;
          practical_focus: string;
          roadmap_id: string;
          sort_order: number;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          code: string;
          created_at?: string;
          description?: string;
          id?: string;
          practical_focus?: string;
          roadmap_id: string;
          sort_order?: number;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          code?: string;
          created_at?: string;
          description?: string;
          id?: string;
          practical_focus?: string;
          roadmap_id?: string;
          sort_order?: number;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "modules_roadmap_id_fkey";
            columns: ["roadmap_id"];
            isOneToOne: false;
            referencedRelation: "roadmaps";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "modules_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          display_name: string;
          email: string;
          id: string;
          preferences_json: NonNullable<Json>;
          role_title: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          display_name: string;
          email: string;
          id: string;
          preferences_json?: NonNullable<Json>;
          role_title?: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          display_name?: string;
          email?: string;
          id?: string;
          preferences_json?: NonNullable<Json>;
          role_title?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      question_options: {
        Row: {
          created_at: string;
          id: string;
          is_correct: boolean;
          label: string;
          option_text: string;
          question_id: string;
          sort_order: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          is_correct?: boolean;
          label: string;
          option_text: string;
          question_id: string;
          sort_order?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_correct?: boolean;
          label?: string;
          option_text?: string;
          question_id?: string;
          sort_order?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "question_options_question_id_fkey";
            columns: ["question_id"];
            isOneToOne: false;
            referencedRelation: "questions";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "question_options_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      questions: {
        Row: {
          archived_at: string | null;
          assessment_id: string;
          created_at: string;
          difficulty: string;
          explanation: string;
          id: string;
          points: number;
          prompt: string;
          question_type: string;
          sort_order: number;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          assessment_id: string;
          created_at?: string;
          difficulty?: string;
          explanation?: string;
          id?: string;
          points?: number;
          prompt: string;
          question_type: string;
          sort_order?: number;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          assessment_id?: string;
          created_at?: string;
          difficulty?: string;
          explanation?: string;
          id?: string;
          points?: number;
          prompt?: string;
          question_type?: string;
          sort_order?: number;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "questions_assessment_id_fkey";
            columns: ["assessment_id"];
            isOneToOne: false;
            referencedRelation: "assessments";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "questions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      resources: {
        Row: {
          archived_at: string | null;
          category: string;
          created_at: string;
          description: string;
          id: string;
          institution: string;
          is_official: boolean;
          language: string;
          level: string;
          material_type: string;
          source_label: string;
          title: string;
          updated_at: string;
          url: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          category: string;
          created_at?: string;
          description?: string;
          id?: string;
          institution?: string;
          is_official?: boolean;
          language?: string;
          level?: string;
          material_type: string;
          source_label?: string;
          title: string;
          updated_at?: string;
          url: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          category?: string;
          created_at?: string;
          description?: string;
          id?: string;
          institution?: string;
          is_official?: boolean;
          language?: string;
          level?: string;
          material_type?: string;
          source_label?: string;
          title?: string;
          updated_at?: string;
          url?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "resources_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      roadmaps: {
        Row: {
          archived_at: string | null;
          created_at: string;
          description: string;
          id: string;
          is_primary: boolean;
          slug: string;
          sort_order: number;
          status: string;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          is_primary?: boolean;
          slug: string;
          sort_order?: number;
          status?: string;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          created_at?: string;
          description?: string;
          id?: string;
          is_primary?: boolean;
          slug?: string;
          sort_order?: number;
          status?: string;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "roadmaps_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      topic_contents: {
        Row: {
          archived_at: string | null;
          body_markdown: string;
          created_at: string;
          editorial_notes: string;
          estimated_read_minutes: number | null;
          id: string;
          key_takeaways: NonNullable<Json>;
          learning_objectives: NonNullable<Json>;
          published_at: string | null;
          status: string;
          summary: string;
          topic_id: string;
          updated_at: string;
          user_id: string;
          version: number;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          body_markdown?: string;
          created_at?: string;
          editorial_notes?: string;
          estimated_read_minutes?: number | null;
          id?: string;
          key_takeaways?: NonNullable<Json>;
          learning_objectives?: NonNullable<Json>;
          published_at?: string | null;
          status?: string;
          summary?: string;
          topic_id: string;
          updated_at?: string;
          user_id: string;
          version?: number;
        };
        Update: {
          archived_at?: string | null;
          body_markdown?: string;
          created_at?: string;
          editorial_notes?: string;
          estimated_read_minutes?: number | null;
          id?: string;
          key_takeaways?: NonNullable<Json>;
          learning_objectives?: NonNullable<Json>;
          published_at?: string | null;
          status?: string;
          summary?: string;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
          version?: number;
        };
        Relationships: [
          {
            foreignKeyName: "topic_contents_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_contents_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      topic_dependencies: {
        Row: {
          created_at: string;
          id: string;
          prerequisite_topic_id: string;
          roadmap_id: string;
          topic_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          prerequisite_topic_id: string;
          roadmap_id: string;
          topic_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          prerequisite_topic_id?: string;
          roadmap_id?: string;
          topic_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topic_dependencies_prerequisite_topic_id_fkey";
            columns: ["prerequisite_topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_dependencies_roadmap_id_fkey";
            columns: ["roadmap_id"];
            isOneToOne: false;
            referencedRelation: "roadmaps";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_dependencies_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_dependencies_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      topic_lessons: {
        Row: {
          archived_at: string | null;
          body_markdown: string;
          created_at: string;
          estimated_minutes: number | null;
          id: string;
          key_takeaways: NonNullable<Json>;
          objective: string;
          published_at: string | null;
          slug: string;
          sort_order: number;
          status: string;
          summary: string;
          title: string;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          body_markdown?: string;
          created_at?: string;
          estimated_minutes?: number | null;
          id?: string;
          key_takeaways?: NonNullable<Json>;
          objective?: string;
          published_at?: string | null;
          slug: string;
          sort_order?: number;
          status?: string;
          summary?: string;
          title: string;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          body_markdown?: string;
          created_at?: string;
          estimated_minutes?: number | null;
          id?: string;
          key_takeaways?: NonNullable<Json>;
          objective?: string;
          published_at?: string | null;
          slug?: string;
          sort_order?: number;
          status?: string;
          summary?: string;
          title?: string;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topic_lessons_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_lessons_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      topic_progress: {
        Row: {
          activity_completed: boolean;
          activity_completed_at: string | null;
          assessment_passed: boolean;
          assessment_passed_at: string | null;
          completed_at: string | null;
          created_at: string;
          id: string;
          manual_unlock: boolean;
          manual_unlock_audit: NonNullable<Json>;
          manual_unlock_reason: string | null;
          manual_unlocked_at: string | null;
          manual_unlocked_by: string | null;
          started_at: string | null;
          status: string;
          theory_completed: boolean;
          theory_completed_at: string | null;
          topic_id: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          activity_completed?: boolean;
          activity_completed_at?: string | null;
          assessment_passed?: boolean;
          assessment_passed_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          manual_unlock?: boolean;
          manual_unlock_audit?: NonNullable<Json>;
          manual_unlock_reason?: string | null;
          manual_unlocked_at?: string | null;
          manual_unlocked_by?: string | null;
          started_at?: string | null;
          status?: string;
          theory_completed?: boolean;
          theory_completed_at?: string | null;
          topic_id: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          activity_completed?: boolean;
          activity_completed_at?: string | null;
          assessment_passed?: boolean;
          assessment_passed_at?: string | null;
          completed_at?: string | null;
          created_at?: string;
          id?: string;
          manual_unlock?: boolean;
          manual_unlock_audit?: NonNullable<Json>;
          manual_unlock_reason?: string | null;
          manual_unlocked_at?: string | null;
          manual_unlocked_by?: string | null;
          started_at?: string | null;
          status?: string;
          theory_completed?: boolean;
          theory_completed_at?: string | null;
          topic_id?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topic_progress_manual_unlocked_by_fkey";
            columns: ["manual_unlocked_by"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_progress_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_progress_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      topic_resources: {
        Row: {
          created_at: string;
          id: string;
          relation_role: string;
          resource_id: string;
          sort_order: number;
          topic_id: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          relation_role?: string;
          resource_id: string;
          sort_order?: number;
          topic_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          relation_role?: string;
          resource_id?: string;
          sort_order?: number;
          topic_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topic_resources_resource_id_fkey";
            columns: ["resource_id"];
            isOneToOne: false;
            referencedRelation: "resources";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_resources_topic_id_fkey";
            columns: ["topic_id"];
            isOneToOne: false;
            referencedRelation: "topics";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topic_resources_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      topics: {
        Row: {
          archived_at: string | null;
          code: string;
          created_at: string;
          description: string;
          difficulty: string;
          estimated_minutes: number;
          id: string;
          module_id: string;
          objective: string;
          require_activity: boolean;
          require_assessment: boolean;
          require_theory: boolean;
          roadmap_id: string;
          slug: string;
          sort_order: number;
          title: string;
          updated_at: string;
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          archived_at?: string | null;
          code: string;
          created_at?: string;
          description?: string;
          difficulty?: string;
          estimated_minutes?: number;
          id?: string;
          module_id: string;
          objective?: string;
          require_activity?: boolean;
          require_assessment?: boolean;
          require_theory?: boolean;
          roadmap_id: string;
          slug: string;
          sort_order?: number;
          title: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          archived_at?: string | null;
          code?: string;
          created_at?: string;
          description?: string;
          difficulty?: string;
          estimated_minutes?: number;
          id?: string;
          module_id?: string;
          objective?: string;
          require_activity?: boolean;
          require_assessment?: boolean;
          require_theory?: boolean;
          roadmap_id?: string;
          slug?: string;
          sort_order?: number;
          title?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "topics_module_id_fkey";
            columns: ["module_id"];
            isOneToOne: false;
            referencedRelation: "modules";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topics_roadmap_id_fkey";
            columns: ["roadmap_id"];
            isOneToOne: false;
            referencedRelation: "roadmaps";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "topics_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      [_ in never]: never;
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema["CompositeTypes"] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
