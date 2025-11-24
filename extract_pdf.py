import os
from pypdf import PdfReader

def extract_content(pdf_path, output_dir):
    if not os.path.exists(output_dir):
        os.makedirs(output_dir)
    
    reader = PdfReader(pdf_path)
    text_content = []
    
    print(f"Processing {len(reader.pages)} pages...")
    
    for i, page in enumerate(reader.pages):
        # Extract text
        text = page.extract_text()
        if text:
            text_content.append(f"--- Page {i+1} ---\n{text}\n")
        
        # Extract images
        for j, image in enumerate(page.images):
            image_name = f"image_page_{i+1}_{j+1}.{image.name.split('.')[-1]}"
            image_path = os.path.join(output_dir, image_name)
            with open(image_path, "wb") as fp:
                fp.write(image.data)
            print(f"Saved image: {image_name}")

    # Save text
    with open(os.path.join(output_dir, "extracted_text.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(text_content))
    
    print("Extraction complete.")

if __name__ == "__main__":
    extract_content("20251121_200019.pdf", "pdf_content")
