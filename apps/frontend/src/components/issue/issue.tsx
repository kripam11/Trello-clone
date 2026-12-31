export function Issue({ issue, deleteIssue, moveIssue }) {
  return (
    <div style={{
      background: "white",
      padding: "15px",
      margin: "12px 0",
      borderRadius: "8px"
    }}>
      <h4>{issue.title}</h4>

      <button onClick={() => deleteIssue(issue.id)}>
        Delete
      </button>

      <button onClick={() => moveIssue(issue.id, "left")}>
        ←
      </button>

      <button onClick={() => moveIssue(issue.id, "right")}>
        →
      </button>
    </div>
  );
}