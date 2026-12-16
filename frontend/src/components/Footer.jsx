import React from "react";

const Footer = ({ completedTasksCount = 0, activeTasksCount = 0 }) => {
  const total = completedTasksCount + activeTasksCount;
  if (total === 0) return null;

  return (
    <footer className="text-center pt-4 pb-8 text-xs text-muted-foreground tabular-nums">
      {completedTasksCount > 0 ? (
        <p>
          Bạn đã hoàn thành{" "}
          <span className="font-semibold text-foreground">
            {completedTasksCount}
          </span>{" "}
          công việc
          {activeTasksCount > 0 && (
            <>
              {" "}
              · còn{" "}
              <span className="font-semibold text-foreground">
                {activeTasksCount}
              </span>{" "}
              việc đang chờ xử lý
            </>
          )}
        </p>
      ) : (
        <p>
          Còn{" "}
          <span className="font-semibold text-foreground">
            {activeTasksCount}
          </span>{" "}
          công việc cần hoàn thành
        </p>
      )}
    </footer>
  );
};

export default Footer;