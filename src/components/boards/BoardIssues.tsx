import { useState, useEffect } from "react";
import { Issue } from "../issue/issue";

export function BoardIssues({ boardId }) {
  const [issues, setIssue] = useState([]);
  const [ws, setWs] = useState(null);
  const [sections, setSections] = useState([]);
  const [newSection, setNewSection] = useState("");
  const [boardLoaded, setBoardLoaded] = useState(false);

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:3002");

    socket.onopen = () => {
      setWs(socket);

      socket.send(JSON.stringify({
        type: "board_subscribe",
        boardId
      }));
    };

    socket.onmessage = (ev) => {
      const data = JSON.parse(ev.data);

      if (data.type === "initial_state") {
        setSections(data.sections);
        setIssue(data.issues);
        setBoardLoaded(true);
      }

      if (data.type === "section_added") {
        setSections(prev => [...prev, data.section]);
      }

      if (data.type === "issue_added") {
        setIssue(prev => [...prev, data.issue]);
      }

      if (data.type === "delete_issue") {
        setIssue(prev =>
          prev.filter(issue => issue.id !== data.issueId)
        );
      }

      if (data.type === "issue_updated") {
        setIssue(prev =>
          prev.map(issue =>
            issue.id === data.issue.id ? data.issue : issue
          )
        );
      }

      if (data.type === "error") {
        alert(data.message);
      }
    };

    socket.onclose = () => setWs(null);

    return () => socket.close();
  }, [boardId]);

  const addSection = () => {
    if (!newSection.trim() || !ws || ws.readyState !== WebSocket.OPEN) {
      return;
    }

    ws.send(JSON.stringify({
      type: "section_added",
      boardId,
      title: newSection.trim()
    }));

    setNewSection("");
  };

  const moveIssue = (issueId, direction) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    ws.send(JSON.stringify({
      type: "move_issue",
      issueId,
      direction
    }));
  };

  const addIssue = (title, sectionId) => {
    if (!title.trim() || !ws || ws.readyState !== WebSocket.OPEN) {
      return;
    }

    ws.send(JSON.stringify({
      type: "issue_added",
      title: title.trim(),
      sectionId,
      boardId
    }));
  };

  const deleteIssue = (id) => {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;

    ws.send(JSON.stringify({
      type: "delete_issue",
      issueId: id
    }));
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: "#f4f5f7",
      padding: "30px"
    }}>
      <h1>My Board</h1>

      <div style={{
        display: "flex",
        gap: "20px",
        alignItems: "flex-start",
        overflowX: "auto"
      }}>
        {sections.map(section => (
          <Section
            key={section.id}
            section={section}
            issues={issues.filter(
              issue => issue.sectionId === section.id
            )}
            addIssue={addIssue}
            deleteIssue={deleteIssue}
            moveIssue={moveIssue}
          />
        ))}

        <div>
          <input
            value={newSection}
            onChange={e => setNewSection(e.target.value)}
            placeholder="Section name"
          />

          <button onClick={addSection} disabled={!boardLoaded}>
            + Add section
          </button>
        </div>
      </div>
    </div>
  );
}

function Section({ section, issues, addIssue, deleteIssue, moveIssue }) {
  const [title, setTitle] = useState("");

  const handleAdd = () => {
    addIssue(title, section.id);
    setTitle("");
  };

  return (
    <div style={{
      minWidth: "260px",
      maxWidth: "260px",
      background: "#e5e7eb",
      padding: "15px",
      borderRadius: "10px"
    }}>
      <h3>{section.title} ({issues.length})</h3>

      {issues.map(issue => (
        <Issue
          key={issue.id}
          issue={issue}
          deleteIssue={deleteIssue}
          moveIssue={moveIssue}
        />
      ))}

      <input
        value={title}
        onChange={e => setTitle(e.target.value)}
        onKeyDown={e => {
          if (e.key === "Enter") handleAdd();
        }}
        placeholder="Enter issue title"
      />

      <button onClick={handleAdd}>
        + Add issue
      </button>
    </div>
  );
}