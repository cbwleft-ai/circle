/**
 * 单轮附件作用域（issue：历史上传附件被重复带入后续不相关任务）。
 *
 * 上行附件只应随「携带它的那一轮 Coordinator 处理」附加到任务：
 * - 处理开始时登记本轮附件，dispatch 期间 get() 返回它们；
 * - 本轮处理结束（含异常）立即清空，绝不跨轮保留。
 *
 * 早期实现把附件放在会话级 map 中且从不清除，导致历史上传的附件
 * 被重复带进后续不相关任务的输入；改为轮次作用域后，附件与
 * 「上传它的那一轮」绑定，用完即弃。
 */
import type { TaskAttachment } from "./types.js";

export class TurnAttachmentScope {
  private current: TaskAttachment[] | undefined;

  /** 登记本轮附件；空/缺省等价于清空 */
  begin(attachments: TaskAttachment[] | undefined): void {
    this.current = attachments && attachments.length > 0 ? attachments : undefined;
  }

  /** 清空本轮附件 */
  end(): void {
    this.current = undefined;
  }

  /** 当前轮次附件（无则 undefined） */
  get(): TaskAttachment[] | undefined {
    return this.current;
  }

  /** 在附件作用域内执行 fn，结束后必定清空（异常也不残留） */
  async run<T>(attachments: TaskAttachment[] | undefined, fn: () => Promise<T>): Promise<T> {
    this.begin(attachments);
    try {
      return await fn();
    } finally {
      this.end();
    }
  }
}
