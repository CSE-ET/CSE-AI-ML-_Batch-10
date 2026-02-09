const API_URL = "http://localhost:5000";

export async function fetchStudents() {
  try {
    const token = localStorage.getItem("token");
    const res = await fetch(`${API_URL}/api/students`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      console.error(`fetchStudents failed: ${res.status} ${res.statusText}`, text);
      // Fallback to cache to keep UI stable
      try {
        const cached = JSON.parse(localStorage.getItem('studentsCache') || '[]');
        return Array.isArray(cached) ? cached : [];
      } catch { return []; }
    }
    return await res.json();
  } catch (err) {
    console.error("fetchStudents error:", err);
    try {
      const cached = JSON.parse(localStorage.getItem('studentsCache') || '[]');
      return Array.isArray(cached) ? cached : [];
    } catch { return []; }
  }
}


export async function addStudent(data, token) {
  const res = await fetch(`${API_URL}/api/students`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "Add failed");
    throw new Error(err || "Add failed");
  }
  return res.json();
}

export async function predictStudent(id, token) {
  const res = await fetch(`${API_URL}/api/predict/${id}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` }
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "Predict failed");
    throw new Error(err || "Predict failed");
  }
  return res.json();
}

export async function PredictStudentAPI(id, token) {
  const res = await fetch(`http://localhost:5000/api/predict/${id}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${token}`
    }
  });
  return res.json();
}

export async function deleteStudent(studentId, token) {
  try {
    const response = await fetch(`${API_URL}/api/students/${studentId}`, {
      method: "DELETE",
      headers: { 
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}` 
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Delete failed");
    }
    
    return await response.json();
  } catch (error) {
    console.error("Delete student error:", error);
    throw error;
  }
}

export async function updateStudent(studentId, data, token) {
  const res = await fetch(`${API_URL}/api/students/${studentId}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`
    },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const err = await res.text().catch(() => "Update failed");
    throw new Error(err || "Update failed");
  }
  return res.json();
}

export async function fetchPredictionHistory(studentId, token) {
  try {
    const response = await fetch(`${API_URL}/api/predict/${studentId}/history`, {
      method: "GET",
      headers: { 
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}` 
      }
    });
    
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.message || "Failed to fetch history");
    }
    
    return await response.json();
  } catch (error) {
    console.error("Fetch prediction history error:", error);
    throw error;
  }
}

export async function sendEmail(data, token) {
  throw new Error("Email sending feature has been removed.");
}

// Job Posts APIs
export async function fetchPosts() {
  const res = await fetch(`${API_URL}/api/posts`);
  return res.json();
}

export async function createPost(data, token) {
  if (!token) {
    throw new Error('Authentication required. Please log in.');
  }
  
  try {
    const res = await fetch(`${API_URL}/api/posts`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(data)
    });

    const responseData = await res.json();

    if (!res.ok) {
      if (res.status === 403) {
        throw new Error("You need admin privileges to perform this action");
      }
      throw new Error(responseData.message || "Failed to create post");
    }

    return responseData;
  } catch (error) {
    console.error("Create post error:", error);
    throw error;
  }
}

export async function updatePost(id, data, token) {
  const res = await fetch(`${API_URL}/api/posts/${id}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: JSON.stringify(data)
  });
  return res.json();
}

export async function deletePost(id, token) {
  const res = await fetch(`${API_URL}/api/posts/${id}`, {
    method: "DELETE",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });
  return res.json();
}
