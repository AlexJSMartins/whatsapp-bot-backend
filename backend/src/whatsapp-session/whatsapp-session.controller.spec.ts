import { Test, TestingModule } from '@nestjs/testing';
import { WhatsappSessionController } from './whatsapp-session.controller';

describe('WhatsappSessionController', () => {
  let controller: WhatsappSessionController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [WhatsappSessionController],
    }).compile();

    controller = module.get<WhatsappSessionController>(WhatsappSessionController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
