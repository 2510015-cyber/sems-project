from typing import List, Dict, Any
from sqlalchemy.orm import Session
from app.models.quiz import Quiz, Question, QuestionType
from app.models.variant import QuizVariant
from app.core.randomization import get_quiz_seed, shuffle_with_seed, get_seeded_random

class VariantService:
    def get_or_create_variant(
        self, db: Session, *, quiz: Quiz, user_id: int, attempt: int = 1
    ) -> QuizVariant:
        # Check if variant already exists
        existing_variant = (
            db.query(QuizVariant)
            .filter(
                QuizVariant.quiz_id == quiz.id,
                QuizVariant.user_id == user_id,
                QuizVariant.attempt_number == attempt
            )
            .first()
        )
        if existing_variant:
            return existing_variant

        # Generate new variant
        seed = get_quiz_seed(quiz.id, user_id, attempt)
        questions = quiz.questions
        
        # 1. Shuffle Questions
        question_ids = [q.id for q in questions]
        if quiz.shuffle_questions:
            question_ids = shuffle_with_seed(question_ids, f"{seed}_questions")

        # 2. Shuffle Options for MCQ
        option_orders = {}
        if quiz.shuffle_options:
            for question in questions:
                if question.question_type == QuestionType.MCQ:
                    options_count = len(question.content.get("options", []))
                    if options_count > 0:
                        indices = list(range(options_count))
                        shuffled_indices = shuffle_with_seed(
                            indices, f"{seed}_q_{question.id}_options"
                        )
                        option_orders[str(question.id)] = shuffled_indices

        # Store layout configuration
        layout_config = {
            "question_ids": question_ids,
            "option_orders": option_orders
        }

        db_variant = QuizVariant(
            quiz_id=quiz.id,
            user_id=user_id,
            attempt_number=attempt,
            seed=seed,
            layout_config=layout_config
        )
        db.add(db_variant)
        db.commit()
        db.refresh(db_variant)
        return db_variant

    def apply_variant_to_quiz(self, quiz_data: Dict[str, Any], variant: QuizVariant) -> Dict[str, Any]:
        """Apply variant layout to quiz data for frontend delivery."""
        layout = variant.layout_config
        question_ids = layout.get("question_ids", [])
        option_orders = layout.get("option_orders", {})

        # Reorder questions
        questions_map = {q["id"]: q for q in quiz_data.get("questions", [])}
        reordered_questions = []
        
        for q_id in question_ids:
            if q_id in questions_map:
                question = questions_map[q_id]
                
                # Reorder options if applicable
                q_id_str = str(q_id)
                if q_id_str in option_orders:
                    indices = option_orders[q_id_str]
                    options = question["content"].get("options", [])
                    if options:
                        reordered_options = [options[i] for i in indices]
                        question["content"]["options"] = reordered_options
                        
                        # Note: We should remove correct_index from the response 
                        # to prevent cheating, but for now we keep it if needed 
                        # for the teacher view.
                
                reordered_questions.append(question)
        
        quiz_data["questions"] = reordered_questions
        return quiz_data

variant_service = VariantService()
