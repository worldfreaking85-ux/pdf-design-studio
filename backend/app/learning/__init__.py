"""
Learning from the newspapers in references/ and the rules in guide/.

  ingest   reads every file (PDF pages, images, news text, guidelines) into examples
  features turns the blocks found on a page into stories with sizes (computer vision)
  embed    embeddings from Gemini / OpenAI for finding similar examples
  train    scikit-learn models: category, importance, sizes, layout templates
  rag      finds and ranks the examples and guidelines that fit new news
  suggest  what the models say about new news (used by the page planner)
  export   fine-tuning files for an LLM and a layout detector
  learner  keeps learning while the server runs
"""
