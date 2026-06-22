import React, { useEffect, useState } from 'react';
import axios from 'axios';

function ClassContentView({ courseId }) {
  const [courseContents, setCourseContents] = useState([]);

  useEffect(() => {
    axios.get(`http://localhost:8080/api/courses/${courseId}/contents`)
      .then(res => {
        setCourseContents(res.data);
      })
      .catch(err => console.error("Error fetching course contents:", err));
  }, [courseId]);

  return (
    <div className="p-6">
      {courseContents.map((item) => (
        <div key={item.section.id} className="mb-6 p-4 border rounded shadow-sm">
          <h2 className="text-xl font-bold text-blue-600">Section: {item.section.title}</h2>
          
          <div className="ml-4 mt-2">
            {item.lessons.map((lm) => (
              <div key={lm.lesson.id} className="mt-3 p-2 bg-gray-50 rounded">
                <h3 className="font-semibold text-lg">{lm.lesson.title}</h3>
                <p className="text-sm text-gray-600">{lm.lesson.content}</p>
                {lm.lesson.videoUrl && (
                  <a href={lm.lesson.videoUrl} target="_blank" className="text-sm text-red-500 underline block mt-1">
                    Watch Video Lesson
                  </a>
                )}

                {/* Materials Files List */}
                {lm.materials.length > 0 && (
                  <div className="mt-2 ml-4">
                    <p className="text-xs font-semibold text-gray-500">Materials & Handouts:</p>
                    <ul className="list-disc ml-4 text-sm">
                      {lm.materials.map(file => (
                        <li key={file.id}>
                          <a href={`http://localhost:8080${file.fileUrl}`} download className="text-blue-500 hover:underline">
                            {file.fileName}
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export default ClassContentView;